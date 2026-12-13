import { query, withTransaction } from "../Config/database.js";
import { conflict, notFound, badRequest } from "../Utils/ApiError.js";
import { parseId } from "../Utils/params.js";
import { calculateAdminFee } from "../Services/pricing.js";
import { createSnapTransaction, handleMidtransNotification, getTransactionStatus } from "../Services/midtrans.js";
import { sendMail } from "../Services/mailer.js";
import { env } from "../Config/env.js";

const formatRp = (num) => `Rp ${Number(num || 0).toLocaleString("id-ID")}`;

// Kirim Email Resi ke Pembeli & Alert Pesanan Masuk ke Penjual saat pembayaran lunas (paid)
const sendOrderPaidEmails = async (orderId) => {
  try {
    const { rows: orderRows } = await query(
      `SELECT o.id, o.midtrans_order_id, o.total, o.payment_method,
              o.shipping_name, o.shipping_phone, o.shipping_address, o.paid_at,
              b.name AS buyer_name, b.email AS buyer_email
         FROM orders o
         JOIN users b ON b.id = o.buyer_id
        WHERE o.id = ?`,
      [orderId]
    );
    if (orderRows.length === 0) return;
    const order = orderRows[0];

    const { rows: items } = await query(
      `SELECT oi.id, oi.title, oi.unit_price, oi.quantity, oi.admin_fee, oi.seller_earning,
              s.id AS store_id, s.name AS store_name,
              u.name AS seller_name, u.email AS seller_email
         FROM order_items oi
         JOIN stores s ON s.id = oi.store_id
         JOIN users u ON u.id = s.owner_id
        WHERE oi.order_id = ?`,
      [orderId]
    );
    if (items.length === 0) return;

    const appUrl = (env.frontendUrl || "https://gamerecycle.online").split(",")[0].trim();
    const invoiceCode = order.midtrans_order_id || `ORDER-${order.id}`;

    // 1. Kirim Email Resi ke Pembeli
    if (order.buyer_email) {
      const itemRowsHtml = items
        .map(
          (it) => `
          <tr>
            <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${it.title} (${it.store_name})</td>
            <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; text-align: center;">${it.quantity}x</td>
            <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; text-align: right;">${formatRp(it.unit_price * it.quantity)}</td>
          </tr>`
        )
        .join("");

      await sendMail({
        to: order.buyer_email,
        subject: `Resi Pembayaran Berhasil - ${invoiceCode} | GameRecycle`,
        text: `Halo ${order.buyer_name}, pembayaran sebesar ${formatRp(order.total)} untuk pesanan ${invoiceCode} telah berhasil diterima.`,
        html: `
          <div style="font-family: sans-serif; max-width: 560px; margin: auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
            <h2 style="margin-top: 0; color: #111827;">Pembayaran Berhasil!</h2>
            <p>Halo <strong>${order.buyer_name}</strong>,</p>
            <p>Terima kasih telah berbelanja di <strong>GameRecycle</strong>. Berikut adalah bukti resi pembayaran kamu:</p>
            <p style="background: #f9fafb; padding: 12px; border-radius: 8px; font-size: 14px;">
              <strong>No. Transaksi:</strong> ${invoiceCode}<br/>
              <strong>Penerima:</strong> ${order.shipping_name} (${order.shipping_phone})<br/>
              <strong>Alamat:</strong> ${order.shipping_address}
            </p>
            <table style="width: 100%; border-collapse: collapse; font-size: 14px; margin: 16px 0;">
              <thead>
                <tr style="background: #f3f4f6;">
                  <th style="padding: 8px; text-align: left;">Produk</th>
                  <th style="padding: 8px; text-align: center;">Qty</th>
                  <th style="padding: 8px; text-align: right;">Subtotal</th>
                </tr>
              </thead>
              <tbody>${itemRowsHtml}</tbody>
              <tfoot>
                <tr>
                  <td colspan="2" style="padding: 10px 8px; font-weight: bold;">Total Dibayar</td>
                  <td style="padding: 10px 8px; font-weight: bold; text-align: right; color: #d97706;">${formatRp(order.total)}</td>
                </tr>
              </tfoot>
            </table>
            <p style="margin-top: 20px;">
              <a href="${appUrl}/orders" style="background: #f59e0b; color: #111827; padding: 10px 18px; border-radius: 8px; text-decoration: none; font-weight: bold;">
                Lihat Pesanan Saya
              </a>
            </p>
          </div>
        `,
      });
    }

    // 2. Kirim Alert Pesanan Masuk ke Setiap Penjual (dikelompokkan per penjual)
    const sellerMap = new Map();
    for (const it of items) {
      if (!it.seller_email) continue;
      if (!sellerMap.has(it.seller_email)) {
        sellerMap.set(it.seller_email, {
          sellerName: it.seller_name,
          storeName: it.store_name,
          items: [],
        });
      }
      sellerMap.get(it.seller_email).items.push(it);
    }

    for (const [sellerEmail, group] of sellerMap.entries()) {
      const totalEarning = group.items.reduce((sum, x) => sum + Number(x.seller_earning || 0), 0);
      const sellerItemsHtml = group.items
        .map(
          (x) =>
            `<li style="margin-bottom: 6px;"><strong>${x.title}</strong> (${x.quantity}x) — Pendapatan bersih: <strong>${formatRp(x.seller_earning)}</strong></li>`
        )
        .join("");

      await sendMail({
        to: sellerEmail,
        subject: `Pesanan Baru Masuk! (${invoiceCode}) - Toko ${group.storeName}`,
        text: `Halo ${group.sellerName}, ada pesanan baru masuk untuk toko ${group.storeName} (${invoiceCode}). Segera proses pengiriman di dashboard penjual.`,
        html: `
          <div style="font-family: sans-serif; max-width: 560px; margin: auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
            <h2 style="margin-top: 0; color: #111827;">Pesanan Baru Masuk!</h2>
            <p>Halo <strong>${group.sellerName}</strong>,</p>
            <p>Produk di toko <strong>${group.storeName}</strong> baru saja dibayar oleh pembeli. Segera kemas dan kirim pesanan berikut:</p>
            <ul>${sellerItemsHtml}</ul>
            <p style="background: #f9fafb; padding: 12px; border-radius: 8px; font-size: 14px;">
              <strong>Total Pendapatan Bersih:</strong> ${formatRp(totalEarning)}<br/>
              <strong>Tujuan Pengiriman:</strong> ${order.shipping_name} (${order.shipping_phone})<br/>
              <strong>Alamat:</strong> ${order.shipping_address}
            </p>
            <p style="margin-top: 20px;">
              <a href="${appUrl}/seller/orders" style="background: #f59e0b; color: #111827; padding: 10px 18px; border-radius: 8px; text-decoration: none; font-weight: bold;">
                Kelola Pesanan Masuk
              </a>
            </p>
          </div>
        `,
      });
    }
  } catch (err) {
    console.error("Gagal mengirim email resi/alert pesanan:", err.message);
  }
};

// Checkout dengan Midtrans Snap: buat order pending, lalu redirect ke halaman pembayaran Midtrans
export const checkout = async (req, res) => {
  const { shipping_name, shipping_phone, shipping_address, payment_method } = req.body;

  const order = await withTransaction(async (db) => {
    const { rows: cart } = await db.query(
      `SELECT c.listing_id, c.quantity, l.title, l.price, l.stock, l.store_id, l.status,
              s.owner_id, u.is_active
         FROM cart_items c
         JOIN listings l ON l.id = c.listing_id
         JOIN stores s   ON s.id = l.store_id
         JOIN users u    ON u.id = s.owner_id
        WHERE c.user_id = ?
        ORDER BY l.id
          FOR UPDATE`,
      [req.user.id]
    );

    if (cart.length === 0) throw conflict("CART_EMPTY", "Your cart is empty");

    // Ambil data pembeli yang sedang login untuk Midtrans customer_details
    const { rows: buyers } = await db.query("SELECT name, email FROM users WHERE id = ?", [req.user.id]);
    const buyer = buyers[0] || {};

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
      first_name: buyer.name || shipping_name || "Customer",
      email: buyer.email,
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

    if (["failed", "deny", "cancel", "expire"].includes(newPaymentStatus)) {
      await query(
        `UPDATE listings l JOIN order_items oi ON oi.listing_id = l.id SET l.stock = l.stock + oi.quantity WHERE oi.order_id = ?`,
        [internalOrderId]
      );
      await query(
        `UPDATE order_items SET status = 'payment_failed' WHERE order_id = ?`,
        [internalOrderId]
      );
    }

    if (shouldCompleteOrder) {
      await query(
        `UPDATE order_items SET status = 'paid' WHERE order_id = ?`,
        [internalOrderId]
      );
      // Kirim email resi ke pembeli & alert pesanan baru ke penjual
      sendOrderPaidEmails(internalOrderId);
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

  if (order.payment_status === "paid" || order.payment_status === "completed") {
    return res.json({ order: { ...order, payment_status: order.payment_status } });
  }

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

        if (["failed", "deny", "cancel", "expire"].includes(newPaymentStatus)) {
          await query(
            `UPDATE listings l JOIN order_items oi ON oi.listing_id = l.id SET l.stock = l.stock + oi.quantity WHERE oi.order_id = ?`,
            [orderId]
          );
          await query(
            `UPDATE order_items SET status = 'payment_failed' WHERE order_id = ?`,
            [orderId]
          );
        }

        if (newPaymentStatus === "paid") {
          await query(
            `UPDATE order_items SET status = 'paid' WHERE order_id = ?`,
            [orderId]
          );
          // Kirim email resi ke pembeli & alert pesanan baru ke penjual
          sendOrderPaidEmails(orderId);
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
    `SELECT id, total, payment_method, shipping_name, shipping_address, created_at FROM orders WHERE buyer_id = ? ORDER BY created_at DESC, id DESC`,
    [req.user.id]
  );
  if (orders.length === 0) return res.json({ items: [] });

  const { rows: lines } = await query(
    `SELECT oi.id, oi.order_id, oi.title, oi.unit_price, oi.quantity, oi.status, s.name AS store_name FROM order_items oi JOIN stores s ON s.id = oi.store_id WHERE oi.order_id IN (?) ORDER BY oi.id`,
    [orders.map((order) => order.id)]
  );

  res.json({ items: orders.map((order) => ({ ...order, items: lines.filter((line) => line.order_id === order.id) })) });
};

// Pembeli menekan "Barang diterima" setelah penjual mengirim.
export const confirmReceived = async (req, res) => {
  const itemId = parseId(req.params.itemId);

  const result = await query(
    `UPDATE order_items SET status = 'completed' WHERE id = ? AND status = 'shipped' AND order_id IN (SELECT id FROM orders WHERE buyer_id = ?)`,
    [itemId, req.user.id]
  );
  if (result.rowCount === 0) throw conflict("INVALID_STATUS_CHANGE", "This order cannot be confirmed yet");

  // Cek apakah semua item di order sudah completed, jika ya update order status
  const { rows: items } = await query(
    `SELECT status FROM order_items WHERE order_id = (SELECT order_id FROM order_items WHERE id = ?)`,
    [itemId]
  );
  const allCompleted = items.every((item) => item.status === "completed");
  if (allCompleted) {
    await query(
      `UPDATE orders SET payment_status = 'completed' WHERE id = (SELECT order_id FROM order_items WHERE id = ?)`,
      [itemId]
    );
  }

  // Kirim notifikasi email ke penjual bahwa barang telah diterima & pesanan terjual selesai
  try {
    const { rows: soldRows } = await query(
      `SELECT oi.title, oi.quantity, oi.seller_earning, o.midtrans_order_id, s.name AS store_name, u.name AS seller_name, u.email AS seller_email FROM order_items oi JOIN orders o ON o.id = oi.order_id JOIN stores s ON s.id = oi.store_id JOIN users u ON u.id = s.owner_id WHERE oi.id = ?`,
      [itemId]
    );
    const sold = soldRows[0];

    if (sold?.seller_email) {
      const appUrl = (env.frontendUrl || "gamerecycle.online").split(",")[0].trim();

      await sendMail({
        to: sold.seller_email,
        subject: `Pesanan Terjual & Selesai - ${sold.title} | GameRecycle`,
        text: `Halo ${sold.seller_name}, pembeli telah mengonfirmasi penerimaan ${sold.title} (${sold.quantity}x). Dana bersih ${formatRp(sold.seller_earning)} telah masuk ke saldo toko ${sold.store_name}.`,
        html: `
          <h2>Pesanan Terjual & Selesai!</h2>
          <p>Halo ${sold.seller_name},</p>
          <p>Pembeli telah mengonfirmasi bahwa barang pesanan dari toko ${sold.store_name} telah diterima dengan baik:</p>
          <p>${sold.title} (${sold.quantity}x)</p>
          <p>${formatRp(sold.seller_earning)}</p>
        `,
      });
    }
  } catch (err) {
    console.error("Gagal mengirim email pesanan terjual:", err.message);
  }

  res.json({ ok: true });
};