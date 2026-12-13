import { query, withTransaction } from "../Config/database.js";
import { conflict, notFound, badRequest } from "../Utils/ApiError.js";
import { parseId } from "../Utils/params.js";
import { calculateAdminFee } from "../Services/pricing.js";
import { createSnapTransaction, handleMidtransNotification, getTransactionStatus } from "../Services/midtrans.js";
import { sendBuyerReceiptEmail, sendSellerOrderNotificationEmail } from "../Services/mailer.js";
import { env } from "../Config/env.js";

// Helper untuk mengambil detail order & mengirim email ke pembeli + penjual
const dispatchOrderPaidEmails = async (internalOrderId) => {
  try {
    const { rows: orderRows } = await query(
      `SELECT o.id, o.midtrans_order_id, o.midtrans_transaction_id, o.total, o.payment_method,
              o.shipping_name, o.shipping_phone, o.shipping_address,
              u.name AS buyer_name, u.email AS buyer_email
         FROM orders o
         JOIN users u ON u.id = o.buyer_id
        WHERE o.id = ?`,
      [internalOrderId]
    );

    if (orderRows.length === 0) return;
    const orderDetail = orderRows[0];

    const { rows: itemRows } = await query(
      `SELECT oi.id, oi.title, oi.unit_price, oi.quantity, oi.seller_earning, oi.store_id,
              s.name AS store_name, seller.id AS seller_id, seller.name AS seller_name, seller.email AS seller_email
         FROM order_items oi
         JOIN stores s ON s.id = oi.store_id
         JOIN users seller ON seller.id = s.owner_id
        WHERE oi.order_id = ?`,
      [internalOrderId]
    );

    if (itemRows.length === 0) return;

    // 1. Kirim resi ke pembeli
    const emailTasks = [sendBuyerReceiptEmail({ order: orderDetail, items: itemRows })];

    // 2. Kelompokkan item berdasarkan penjual/toko (jika pembeli beli dari >1 toko sekaligus)
    const sellerMap = new Map();
    for (const item of itemRows) {
      if (!sellerMap.has(item.seller_id)) {
        sellerMap.set(item.seller_id, {
          seller: {
            seller_name: item.seller_name,
            seller_email: item.seller_email,
            store_name: item.store_name,
          },
          items: [],
        });
      }
      sellerMap.get(item.seller_id).items.push(item);
    }

    for (const { seller, items } of sellerMap.values()) {
      emailTasks.push(
        sendSellerOrderNotificationEmail({
          order: orderDetail,
          seller,
          sellerItems: items,
        })
      );
    }

    await Promise.allSettled(emailTasks);
  } catch (err) {
    console.error("Gagal memproses pengiriman email order:", err);
  }
};

// Checkout dengan Midtrans Snap: buat order pending, lalu redirect ke halaman pembayaran Midtrans
export const checkout = async (req, res) => {
  const { shipping_name, shipping_phone, shipping_address, payment_method } = req.body;

  const order = await withTransaction(async (db) => {
    const { rows: cart } = await db.query(
      `SELECT c.listing_id, c.quantity, l.title, l.price, l.stock, l.store_id, l.status,
              s.owner_id, seller.is_active, buyer.name AS buyer_name, buyer.email AS buyer_email
         FROM cart_items c
         JOIN listings l     ON l.id = c.listing_id
         JOIN stores s       ON s.id = l.store_id
         JOIN users seller   ON seller.id = s.owner_id
         JOIN users buyer    ON buyer.id = c.user_id
        WHERE c.user_id = ?
        ORDER BY l.id
          FOR UPDATE`,
      [req.user.id]
    );

    if (cart.length === 0) throw conflict("CART_EMPTY", "Your cart is empty");

    for (const item of cart) {
      const sellable = item.status === "approved" && item.is_active && item.owner_id !== req.user.id;
      if (!sellable || item.stock < item.quantity) {
        throw conflict("CART_ITEM_UNAVAILABLE", `"${item.title}" is no longer available in that quantity`);
      }
    }

    const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const { insertId: orderId } = await db.query(
      `INSERT INTO orders (buyer_id, payment_method, shipping_name, shipping_phone, shipping_address, total, payment_status)
       VALUES (?, ?, ?, ?, ?, ?, 'pending_payment')`,
      [req.user.id, payment_method, shipping_name, shipping_phone, shipping_address, total]
    );

    const itemDetails = [];
    for (const item of cart) {
      const lineTotal = item.price * item.quantity;
      const adminFee = calculateAdminFee(lineTotal);

      await db.query("UPDATE listings SET stock = stock - ? WHERE id = ?", [item.quantity, item.listing_id]);
      await db.query(
        `INSERT INTO order_items (order_id, listing_id, store_id, title, unit_price, quantity, admin_fee, seller_earning, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'awaiting_payment')`,
        [orderId, item.listing_id, item.store_id, item.title, item.price, item.quantity, adminFee, lineTotal - adminFee]
      );

      itemDetails.push({
        id: String(item.listing_id),
        price: item.price,
        quantity: item.quantity,
        name: item.title,
        brand: "GameRecycle",
        category: "Game",
        merchant_name: "GameRecycle",
      });
    }

    await db.query("DELETE FROM cart_items WHERE user_id = ?", [req.user.id]);

    // Buat transaksi Midtrans Snap
    const midtransOrderId = `ORDER-${orderId}-${Date.now()}`;
    await db.query("UPDATE orders SET midtrans_order_id = ? WHERE id = ?", [midtransOrderId, orderId]);

    const snapParams = {
      transaction_details: {
        order_id: midtransOrderId,
        gross_amount: total,
      },
      customer_details: {
        first_name: cart[0].buyer_name || "Customer",
        email: cart[0].buyer_email,
        phone: shipping_phone,
        shipping_address: {
          first_name: shipping_name,
          phone: shipping_phone,
          address: shipping_address,
        },
      },
      item_details: itemDetails,
      callbacks: {
        finish: `${env.publicUrl}/checkout/finish?status=success&order_id=${midtransOrderId}`,
        error: `${env.publicUrl}/checkout/finish?status=error&order_id=${midtransOrderId}`,
        pending: `${env.publicUrl}/checkout/finish?status=pending&order_id=${midtransOrderId}`,
      },
      expiry: {
        start_time: new Date().toISOString().slice(0, 19).replace("T", " ") + " +0000",
        unit: "minute",
        duration: 30,
      },
    };

    const snapResponse = await createSnapTransaction(snapParams);

    return {
      id: orderId,
      total,
      midtransOrderId,
      snapToken: snapResponse.token,
      redirectUrl: snapResponse.redirect_url,
    };
  });

  res.status(201).json({ order });
};

// Webhook Midtrans notification handler
export const midtransNotification = async (req, res) => {
  try {
    const notification = await handleMidtransNotification(req.body);
    const { order_id, transaction_status, transaction_id, fraud_status } = notification;

    // Extract our internal order ID from midtrans_order_id (format: ORDER-{id}-{timestamp})
    const match = order_id.match(/^ORDER-(\d+)-\d+$/);
    if (!match) {
      console.warn("Invalid Midtrans order_id format:", order_id);
      return res.status(200).json({ message: "Invalid order format" });
    }

    const internalOrderId = parseInt(match[1], 10);

    const { rows: orders } = await query(
      `SELECT id, payment_status FROM orders WHERE id = ?`,
      [internalOrderId]
    );

    if (orders.length === 0) {
      console.warn("Order not found:", internalOrderId);
      return res.status(200).json({ message: "Order not found" });
    }

    const order = orders[0];

    // Idempotency: skip if already processed
    if (order.payment_status === "paid" || order.payment_status === "completed") {
      return res.status(200).json({ message: "Already processed" });
    }

    let newPaymentStatus = "pending_payment";
    let shouldCompleteOrder = false;

    switch (transaction_status) {
      case "capture":
        if (fraud_status === "challenge") {
          newPaymentStatus = "pending_payment";
        } else if (fraud_status === "accept") {
          newPaymentStatus = "paid";
          shouldCompleteOrder = true;
        }
        break;
      case "settlement":
        newPaymentStatus = "paid";
        shouldCompleteOrder = true;
        break;
      case "pending":
        newPaymentStatus = "pending_payment";
        break;
      case "deny":
      case "cancel":
      case "expire":
        newPaymentStatus = "failed";
        break;
      case "refund":
        newPaymentStatus = "refunded";
        break;
    }

    await query(
      `UPDATE orders SET payment_status = ?, midtrans_transaction_id = ?, paid_at = CASE WHEN ? = 'paid' THEN NOW() ELSE paid_at END WHERE id = ?`,
      [newPaymentStatus, transaction_id, newPaymentStatus, internalOrderId]
    );

    // Jika pembayaran gagal/expire, kembalikan stok
    if (["failed", "deny", "cancel", "expire"].includes(newPaymentStatus)) {
      await query(
        `UPDATE listings l
         JOIN order_items oi ON oi.listing_id = l.id
         SET l.stock = l.stock + oi.quantity
         WHERE oi.order_id = ?`,
        [internalOrderId]
      );
      await query(
        `UPDATE order_items SET status = 'payment_failed' WHERE order_id = ?`,
        [internalOrderId]
      );
    }

    // Jika pembayaran berhasil, update status order_items ke 'paid' & kirim email resi + notif penjual
    if (shouldCompleteOrder) {
      await query(
        `UPDATE order_items SET status = 'paid' WHERE order_id = ?`,
        [internalOrderId]
      );
      await dispatchOrderPaidEmails(internalOrderId);
    }

    console.log(`Midtrans notification: order ${internalOrderId} -> ${transaction_status} (${newPaymentStatus})`);
    res.status(200).json({ message: "OK" });
  } catch (error) {
    console.error("Midtrans notification error:", error);
    res.status(200).json({ message: "Error processed" });
  }
};

// Cek status pembayaran manual (fallback jika webhook gagal)
export const checkPaymentStatus = async (req, res) => {
  const orderId = parseId(req.params.id);

  const { rows: orders } = await query(
    `SELECT id, payment_status, midtrans_order_id, midtrans_transaction_id FROM orders WHERE id = ? AND buyer_id = ?`,
    [orderId, req.user.id]
  );

  if (orders.length === 0) throw notFound("ORDER_NOT_FOUND", "Order not found");

  const order = orders[0];

  // Jika sudah paid/completed, return langsung
  if (order.payment_status === "paid" || order.payment_status === "completed") {
    return res.json({ order: { ...order, payment_status: order.payment_status } });
  }

  // Jika pending dan ada midtrans_order_id, cek ke Midtrans
  if (order.midtrans_order_id) {
    try {
      const status = await getTransactionStatus(order.midtrans_order_id);
      const { transaction_status, transaction_id, fraud_status } = status;

      let newPaymentStatus = order.payment_status;
      if (transaction_status === "settlement" || (transaction_status === "capture" && fraud_status === "accept")) {
        newPaymentStatus = "paid";
      } else if (["deny", "cancel", "expire"].includes(transaction_status)) {
        newPaymentStatus = "failed";
      } else if (transaction_status === "refund") {
        newPaymentStatus = "refunded";
      } else if (transaction_status === "pending") {
        newPaymentStatus = "pending_payment";
      }

      if (newPaymentStatus !== order.payment_status) {
        await query(
          `UPDATE orders SET payment_status = ?, midtrans_transaction_id = ?, paid_at = CASE WHEN ? = 'paid' THEN NOW() ELSE paid_at END WHERE id = ?`,
          [newPaymentStatus, transaction_id, newPaymentStatus, orderId]
        );

        // Jika pembayaran gagal/expire, kembalikan stok
        if (["failed", "deny", "cancel", "expire"].includes(newPaymentStatus)) {
          await query(
            `UPDATE listings l
             JOIN order_items oi ON oi.listing_id = l.id
             SET l.stock = l.stock + oi.quantity
             WHERE oi.order_id = ?`,
            [orderId]
          );
          await query(
            `UPDATE order_items SET status = 'payment_failed' WHERE order_id = ?`,
            [orderId]
          );
        }

        // Jika pembayaran berhasil, dana masuk escrow & kirim email resi + notif penjual
        if (newPaymentStatus === "paid") {
          await query(
            `UPDATE order_items SET status = 'paid' WHERE order_id = ?`,
            [orderId]
          );
          await dispatchOrderPaidEmails(orderId);
        }
      }

      return res.json({ order: { ...order, payment_status: newPaymentStatus } });
    } catch (error) {
      console.error("Check payment status error:", error);
      return res.json({ order });
    }
  }

  res.json({ order });
};

// Riwayat pembelian milik user yang login.
export const listMyOrders = async (req, res) => {
  const { rows: orders } = await query(
    `SELECT id, total, payment_method, shipping_name, shipping_address, created_at
       FROM orders WHERE buyer_id = ? ORDER BY created_at DESC, id DESC`,
    [req.user.id]
  );
  if (orders.length === 0) return res.json({ items: [] });

  const { rows: lines } = await query(
    `SELECT oi.id, oi.order_id, oi.title, oi.unit_price, oi.quantity, oi.status, s.name AS store_name
       FROM order_items oi JOIN stores s ON s.id = oi.store_id
      WHERE oi.order_id IN (?)
      ORDER BY oi.id`,
    [orders.map((order) => order.id)]
  );

  res.json({ items: orders.map((order) => ({ ...order, items: lines.filter((line) => line.order_id === order.id) })) });
};

// Pembeli menekan "Barang diterima" setelah penjual mengirim.
export const confirmReceived = async (req, res) => {
  const result = await query(
    `UPDATE order_items SET status = 'completed'
      WHERE id = ? AND status = 'shipped'
        AND order_id IN (SELECT id FROM orders WHERE buyer_id = ?)`,
    [parseId(req.params.itemId), req.user.id]
  );
  if (result.rowCount === 0) throw conflict("INVALID_STATUS_CHANGE", "This order cannot be confirmed yet");

  // Cek apakah semua item di order sudah completed, jika ya update order status
  const { rows: items } = await query(
    `SELECT status FROM order_items WHERE order_id = (SELECT order_id FROM order_items WHERE id = ?)`,
    [parseId(req.params.itemId)]
  );
  const allCompleted = items.every(item => item.status === 'completed');
  if (allCompleted) {
    await query(
      `UPDATE orders SET payment_status = 'completed' WHERE id = (SELECT order_id FROM order_items WHERE id = ?)`,
      [parseId(req.params.itemId)]
    );
  }

  res.json({ ok: true });
};

