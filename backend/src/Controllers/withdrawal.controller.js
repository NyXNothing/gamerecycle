import { query, withTransaction } from "../Config/database.js";
import { conflict, notFound, badRequest } from "../Utils/ApiError.js";
import { parseId } from "../Utils/params.js";
import { env } from "../Config/env.js";

// Admin fee percent untuk withdrawal (sama dengan fee penjualan = 5%)
const WITHDRAWAL_ADMIN_FEE_PERCENT = 5;
const MIN_WITHDRAWAL_AMOUNT = 10000; // Minimal penarikan Rp 10.000
const MAX_WITHDRAWAL_AMOUNT = 50000000; // Maksimal penarikan Rp 50.000.000

// Validasi nomor rekening bank Indonesia (basic)
const validateBankAccount = (bankName, accountNumber) => {
  const cleanAccount = accountNumber.replace(/\s/g, "");
  if (!/^\d{10,16}$/.test(cleanAccount)) {
    return false;
  }
  // Basic validation for major Indonesian banks
  const bankPatterns = {
    bca: /^\d{10,16}$/,
    mandiri: /^\d{10,16}$/,
    bri: /^\d{10,16}$/,
    bni: /^\d{10,16}$/,
    cimb: /^\d{10,16}$/,
    danamon: /^\d{10,16}$/,
    permata: /^\d{10,16}$/,
    btin: /^\d{10,16}$/,
    ocbc: /^\d{10,16}$/,
    maybank: /^\d{10,16}$/,
    "bank mega": /^\d{10,16}$/,
    "bank neo": /^\d{10,16}$/,
    "bank jago": /^\d{10,16}$/,
    "bank bjb": /^\d{10,16}$/,
    "bank bpr": /^\d{10,16}$/,
    "bank syariah": /^\d{10,16}$/,
  };
  const normalizedBank = bankName.toLowerCase().trim();
  const pattern = bankPatterns[normalizedBank] || /^\d{10,16}$/;
  return pattern.test(cleanAccount);
};

// Request penarikan dana oleh penjual
export const requestWithdrawal = async (req, res) => {
  const { bank_name, bank_account, account_holder, amount } = req.body;

  // Validasi input
  if (!bank_name || !bank_account || !account_holder) {
    throw badRequest("VALIDATION_ERROR", "Bank name, account number, and account holder are required");
  }

  if (!validateBankAccount(bank_name, bank_account)) {
    throw badRequest("VALIDATION_ERROR", "Invalid bank account number format");
  }

  if (account_holder.trim().length < 3 || account_holder.trim().length > 100) {
    throw badRequest("VALIDATION_ERROR", "Account holder name must be 3-100 characters");
  }

  // Hitung saldo tersedia (seller_earning dari order_items yang completed - total withdrawn)
  const { rows: earnings } = await query(
    `SELECT COALESCE(SUM(seller_earning), 0) AS total_earned
       FROM order_items
      WHERE store_id = ? AND status = 'completed'`,
    [req.user.storeId]
  );

  const { rows: withdrawn } = await query(
    `SELECT COALESCE(SUM(amount), 0) AS total_withdrawn
       FROM withdrawals
      WHERE store_id = ? AND status IN ('pending', 'processing', 'completed')`,
    [req.user.storeId]
  );

  const availableBalance = earnings[0].total_earned - withdrawn[0].total_withdrawn;

  if (availableBalance <= 0) {
    throw conflict("INSUFFICIENT_BALANCE", "No available balance to withdraw");
  }

  // Validasi jumlah penarikan
  const requestedAmount = amount ? Math.round(Number(amount)) : availableBalance;
  if (isNaN(requestedAmount) || requestedAmount < MIN_WITHDRAWAL_AMOUNT) {
    throw badRequest("VALIDATION_ERROR", `Minimum withdrawal amount is Rp ${MIN_WITHDRAWAL_AMOUNT.toLocaleString()}`);
  }
  if (requestedAmount > MAX_WITHDRAWAL_AMOUNT) {
    throw badRequest("VALIDATION_ERROR", `Maximum withdrawal amount is Rp ${MAX_WITHDRAWAL_AMOUNT.toLocaleString()}`);
  }
  if (requestedAmount > availableBalance) {
    throw badRequest("VALIDATION_ERROR", "Requested amount exceeds available balance");
  }

  const adminFee = Math.round((requestedAmount * WITHDRAWAL_ADMIN_FEE_PERCENT) / 100);
  const netAmount = requestedAmount - adminFee;

  if (netAmount <= 0) {
    throw conflict("AMOUNT_TOO_SMALL", "Net amount after fee is too small");
  }

  const withdrawal = await withTransaction(async (db) => {
    const { insertId } = await db.query(
      `INSERT INTO withdrawals (store_id, amount, admin_fee, net_amount, bank_name, bank_account, account_holder, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [req.user.storeId, requestedAmount, adminFee, netAmount, bank_name.trim(), bank_account.trim(), account_holder.trim()]
    );

    return {
      id: insertId,
      amount: requestedAmount,
      admin_fee: adminFee,
      net_amount: netAmount,
      bank_name: bank_name.trim(),
      bank_account: bank_account.trim(),
      account_holder: account_holder.trim(),
      status: "pending",
    };
  });

  res.status(201).json({ withdrawal });
};

// Lihat riwayat penarikan milik penjual
export const listMyWithdrawals = async (req, res) => {
  const { rows } = await query(
    `SELECT id, amount, admin_fee, net_amount, bank_name, bank_account, account_holder, status, created_at, processed_at
       FROM withdrawals
      WHERE store_id = ?
      ORDER BY created_at DESC`,
    [req.user.storeId]
  );

  res.json({ items: rows });
};

// Lihat detail saldo tersedia
export const getBalance = async (req, res) => {
  const { rows: earnings } = await query(
    `SELECT COALESCE(SUM(seller_earning), 0) AS total_earned
       FROM order_items
      WHERE store_id = ? AND status = 'completed'`,
    [req.user.storeId]
  );

  const { rows: withdrawn } = await query(
    `SELECT COALESCE(SUM(amount), 0) AS total_withdrawn
       FROM withdrawals
      WHERE store_id = ? AND status IN ('pending', 'processing', 'completed')`,
    [req.user.storeId]
  );

  const totalEarned = earnings[0].total_earned;
  const totalWithdrawn = withdrawn[0].total_withdrawn;
  const availableBalance = totalEarned - totalWithdrawn;

  // Breakdown per order_item
  const { rows: items } = await query(
    `SELECT oi.id, oi.title, oi.unit_price, oi.quantity, oi.seller_earning, oi.status, o.created_at AS order_date
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
      WHERE oi.store_id = ? AND oi.status = 'completed'
      ORDER BY oi.created_at DESC`,
    [req.user.storeId]
  );

  res.json({
    total_earned: totalEarned,
    total_withdrawn: totalWithdrawn,
    available_balance: availableBalance,
    earnings_breakdown: items,
  });
};

// Admin: daftar semua penarikan (untuk diproses)
export const listAllWithdrawals = async (req, res) => {
  const { status } = req.query;

  let whereClause = "";
  const params = [];

  if (status) {
    whereClause = "WHERE w.status = ?";
    params.push(status);
  }

  const { rows } = await query(
    `SELECT w.*, s.name AS store_name, u.name AS owner_name, u.email AS owner_email
       FROM withdrawals w
       JOIN stores s ON s.id = w.store_id
       JOIN users u ON u.id = s.owner_id
       ${whereClause}
      ORDER BY w.created_at DESC`,
    params
  );

  res.json({ items: rows });
};

// Admin: proses penarikan (approve/reject)
export const processWithdrawal = async (req, res) => {
  const withdrawalId = parseId(req.params.id);
  const { action, admin_note } = req.body; // action: 'approve' | 'reject'

  if (!["approve", "reject"].includes(action)) {
    throw badRequest("VALIDATION_ERROR", "Action must be 'approve' or 'reject'");
  }

  const { rows: withdrawals } = await query(
    `SELECT * FROM withdrawals WHERE id = ?`,
    [withdrawalId]
  );

  if (withdrawals.length === 0) throw notFound("WITHDRAWAL_NOT_FOUND", "Withdrawal not found");

  const withdrawal = withdrawals[0];

  if (withdrawal.status !== "pending") {
    throw conflict("INVALID_STATUS", `Withdrawal already ${withdrawal.status}`);
  }

  const newStatus = action === "approve" ? "processing" : "rejected";

  await withTransaction(async (db) => {
    await db.query(
      `UPDATE withdrawals SET status = ?, admin_note = ?, processed_at = NOW() WHERE id = ?`,
      [newStatus, admin_note?.trim() ?? null, withdrawalId]
    );
  });

  // TODO: Jika approve, integrasi ke sistem disbursement bank (Midtrans Disbursement, Flip, Xendit, dll.)
  // Untuk sekarang manual transfer oleh admin

  res.json({
    ok: true,
    withdrawal: { ...withdrawal, status: newStatus, admin_note: admin_note?.trim() ?? null, processed_at: new Date().toISOString() },
  });
};