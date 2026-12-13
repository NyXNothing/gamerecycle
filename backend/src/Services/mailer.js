import { env } from "../Config/env.js";

const formatRupiah = (amount) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(amount);

// Kirim email via Brevo HTTPS API (lolos blokir port SMTP di server cloud seperti Railway).
export const sendMail = async ({ to, subject, text, html }) => {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) return { sent: false };

  // Ekstrak nama & email dari MAIL_FROM (misal: "GameRecycle <irghy230@gmail.com>")
  const rawFrom = env.smtp.from || "GameRecycle <irghy230@gmail.com>";
  const match = rawFrom.match(/^(.*?)\s*<(.+?)>$/);
  const sender = match
    ? { name: match[1].replace(/^["']|["']$/g, "").trim(), email: match[2].trim() }
    : { name: "GameRecycle", email: rawFrom.trim() };

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "api-key": apiKey,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      sender,
      to: [{ email: to }],
      subject,
      htmlContent: html || undefined,
      textContent: text || undefined,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Brevo API error (${response.status}): ${errText}`);
  }

  return { sent: true };
};

// 1. Kirim Resi Pembelian ke Pembeli
export const sendBuyerReceiptEmail = async ({ order, items }) => {
  const itemsHtml = items
    .map(
      (item) => `
      <tr>
        <td style="padding: 8px; border-bottom: 1px solid #eee;">${item.title} (${item.store_name})</td>
        <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: center;">${item.quantity}</td>
        <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: right;">${formatRupiah(item.unit_price * item.quantity)}</td>
      </tr>`
    )
    .join("");

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; color: #333;">
      <h2 style="color: #16a34a;">Pembayaran Berhasil! Ini Resi Kamu</h2>
      <p>Halo <b>${order.buyer_name}</b>, terima kasih sudah berbelanja di <b>GameRecycle</b>.</p>
      <div style="background: #f8fafc; padding: 14px; border-radius: 8px; margin: 16px 0;">
        <p style="margin: 4px 0;"><b>No. Resi / Order ID:</b> ${order.midtrans_order_id || `#${order.id}`}</p>
        <p style="margin: 4px 0;"><b>ID Transaksi:</b> ${order.midtrans_transaction_id || "-"}</p>
        <p style="margin: 4px 0;"><b>Metode Pembayaran:</b> ${order.payment_method || "-"}</p>
        <p style="margin: 4px 0;"><b>Penerima:</b> ${order.shipping_name} (${order.shipping_phone})</p>
        <p style="margin: 4px 0;"><b>Alamat Pengiriman:</b> ${order.shipping_address}</p>
      </div>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px;">
        <thead>
          <tr style="background: #f1f5f9;">
            <th style="padding: 8px; text-align: left;">Produk</th>
            <th style="padding: 8px; text-align: center;">Qty</th>
            <th style="padding: 8px; text-align: right;">Subtotal</th>
          </tr>
        </thead>
        <tbody>${itemsHtml}</tbody>
      </table>
      <h3 style="text-align: right;">Total Dibayar: ${formatRupiah(order.total)}</h3>
      <p style="font-size: 13px; color: #64748b;">Simpan email ini sebagai bukti pembayaran resmi. Penjual akan segera memproses pesanan kamu.</p>
    </div>
  `;

  return sendMail({
    to: order.buyer_email,
    subject: `[Resi Pembelian] Pesanan ${order.midtrans_order_id || `#${order.id}`} - GameRecycle`,
    html,
  });
};

// 2. Kirim Notifikasi Pesanan Masuk & Barang Terjual ke Penjual
export const sendSellerOrderNotificationEmail = async ({ order, seller, sellerItems }) => {
  const totalSellerEarning = sellerItems.reduce((sum, item) => sum + Number(item.seller_earning), 0);

  const itemsHtml = sellerItems
    .map(
      (item) => `
      <tr>
        <td style="padding: 8px; border-bottom: 1px solid #eee;">${item.title}</td>
        <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: center;">${item.quantity}</td>
        <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: right;">${formatRupiah(item.seller_earning)}</td>
      </tr>`
    )
    .join("");

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; color: #333;">
      <h2 style="color: #2563eb;">Pesanan Masuk! Barang Kamu Terjual</h2>
      <p>Halo <b>${seller.seller_name}</b> (Toko: <b>${seller.store_name}</b>), ada pesanan baru yang sudah lunas dibayar pembeli!</p>
      <div style="background: #f8fafc; padding: 14px; border-radius: 8px; margin: 16px 0;">
        <p style="margin: 4px 0;"><b>No. Order:</b> ${order.midtrans_order_id || `#${order.id}`}</p>
        <p style="margin: 4px 0;"><b>Nama Pembeli:</b> ${order.shipping_name} (${order.shipping_phone})</p>
        <p style="margin: 4px 0;"><b>Alamat Tujuan:</b> ${order.shipping_address}</p>
      </div>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px;">
        <thead>
          <tr style="background: #f1f5f9;">
            <th style="padding: 8px; text-align: left;">Produk Terjual</th>
            <th style="padding: 8px; text-align: center;">Qty</th>
            <th style="padding: 8px; text-align: right;">Pendapatan Bersih</th>
          </tr>
        </thead>
        <tbody>${itemsHtml}</tbody>
      </table>
      <h3 style="text-align: right;">Total Pendapatan Kamu: ${formatRupiah(totalSellerEarning)}</h3>
      <p style="font-size: 13px; color: #64748b;">Dana aman tersimpan di escrow GameRecycle dan akan diteruskan setelah pembeli mengonfirmasi barang diterima. Segera proses pengiriman di dashboard toko kamu!</p>
    </div>
  `;

  return sendMail({
    to: seller.seller_email,
    subject: `[Barang Terjual] Pesanan Baru ${order.midtrans_order_id || `#${order.id}`} - GameRecycle`,
    html,
  });
};
