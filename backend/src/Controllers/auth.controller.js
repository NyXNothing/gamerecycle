import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../Config/env.js";
import { query, withTransaction } from "../Config/database.js";
import { ApiError, badRequest, conflict, unauthorized } from "../Utils/ApiError.js";
import { RESET_TOKEN_MINUTES, sendPasswordResetEmail, sendVerificationEmail } from "../Services/passwordReset.js";

const signToken = (user) =>
  jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, { algorithm: "HS256", expiresIn: env.jwtExpiresIn });

const sha256 = (text) => crypto.createHash("sha256").update(text).digest("hex");

// Hanya data yang aman dikirim ke browser (tanpa password_hash).
const toPublicUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  store_id: user.store_id ?? null,
});

const generateOtp = () => String(crypto.randomInt(100000, 1000000));

export const register = async (req, res) => {
  const { name, email, password } = req.body;

  const existing = await query("SELECT 1 FROM users WHERE email = ?", [email]);
  if (existing.rowCount > 0) throw conflict("EMAIL_TAKEN", "Email is already registered");

  const passwordHash = await bcrypt.hash(password, 10);
  const otp = generateOtp();

  // Simpan data pendaftaran + OTP di dalam JWT sementara (15 menit)
  const verifyToken = jwt.sign(
    { purpose: "verify_email", name, email, passwordHash, otp },
    env.jwtSecret,
    { algorithm: "HS256", expiresIn: "15m" }
  );

  await sendVerificationEmail({ to: email, name, otp });

  res.status(200).json({
    requiresVerification: true,
    verifyToken,
    message: "Kode OTP 6 digit telah dikirim ke email kamu.",
  });
};

export const checkVerificationStatus = async (req, res) => {
  const email = String(req.query.email || "").trim().toLowerCase();
  if (!email) return res.json({ verified: false });

  const existing = await query("SELECT 1 FROM users WHERE email = ?", [email]);
  res.json({ verified: existing.rowCount > 0 });
};

export const resendVerification = async (req, res) => {
  const { token } = req.body;
  if (!token) throw badRequest("MISSING_TOKEN", "Sesi pendaftaran tidak ditemukan");

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"] });
  } catch {
    throw badRequest("INVALID_VERIFY_TOKEN", "Sesi pendaftaran kedaluwarsa, silakan daftar ulang.");
  }

  if (payload.purpose !== "verify_email") {
    throw badRequest("INVALID_VERIFY_TOKEN", "Token tidak valid");
  }

  const existing = await query("SELECT 1 FROM users WHERE email = ?", [payload.email]);
  if (existing.rowCount > 0) {
    throw conflict("EMAIL_TAKEN", "Email sudah terdaftar, silakan langsung masuk.");
  }

  const newOtp = generateOtp();
  const freshToken = jwt.sign(
    { purpose: "verify_email", name: payload.name, email: payload.email, passwordHash: payload.passwordHash, otp: newOtp },
    env.jwtSecret,
    { algorithm: "HS256", expiresIn: "15m" }
  );

  await sendVerificationEmail({ to: payload.email, name: payload.name, otp: newOtp });

  res.json({ ok: true, verifyToken: freshToken });
};

export const verifyEmail = async (req, res) => {
  const { token, otp } = req.body;

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"] });
  } catch {
    throw badRequest("INVALID_VERIFY_TOKEN", "Kode OTP sudah kedaluwarsa. Silakan kirim ulang kode.");
  }

  if (payload.purpose !== "verify_email") {
    throw badRequest("INVALID_VERIFY_TOKEN", "Token verifikasi tidak valid");
  }

  if (String(payload.otp) !== String(otp).trim()) {
    throw badRequest("INVALID_OTP", "Kode OTP salah. Silakan cek kembali email kamu.");
  }

  const { name, email, passwordHash } = payload;

  const existing = await query(
    `SELECT u.id, u.name, u.email, u.role, s.id AS store_id
       FROM users u LEFT JOIN stores s ON s.owner_id = u.id
      WHERE u.email = ?`,
    [email]
  );
  if (existing.rowCount > 0) {
    const existingUser = existing.rows[0];
    return res.json({ token: signToken(existingUser), user: toPublicUser(existingUser) });
  }

  const { insertId } = await query(
    "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
    [name, email, passwordHash]
  );

  const user = { id: insertId, name, email, role: "user", store_id: null };
  res.status(201).json({ token: signToken(user), user: toPublicUser(user) });
};


export const login = async (req, res) => {
  const { email, password } = req.body;

  const { rows } = await query(
    `SELECT u.*, s.id AS store_id FROM users u
       LEFT JOIN stores s ON s.owner_id = u.id
      WHERE u.email = ?`,
    [email]
  );
  const user = rows[0];

  // Pesan sengaja sama untuk "email tidak ada" dan "password salah" agar email tidak bisa ditebak.
  const passwordMatches = user && (await bcrypt.compare(password, user.password_hash));
  if (!passwordMatches) throw unauthorized("INVALID_CREDENTIALS", "Wrong email or password");
  if (!user.is_active) throw new ApiError(403, "ACCOUNT_SUSPENDED", "This account is suspended");

  res.json({ token: signToken(user), user: toPublicUser(user) });
};

// Dipakai frontend untuk memastikan token masih valid dan mengambil data terbaru.
export const me = (req, res) => {
  const { id, name, email, role, storeId } = req.user;
  res.json({ user: { id, name, email, role, store_id: storeId } });
};

// Langkah 1 lupa kata sandi: kirim tautan reset ke email.
// Jawabannya selalu sama, baik email terdaftar maupun tidak, supaya email orang lain tidak bisa ditebak.
export const forgotPassword = async (req, res) => {
  const { email, lang } = req.body;

  const { rows } = await query("SELECT id, name, is_active FROM users WHERE email = ?", [email]);
  const user = rows[0];

  if (user?.is_active) {
    const token = crypto.randomBytes(32).toString("hex"); // 64 karakter acak, hanya dikirim lewat email
    // Hanya tautan terbaru yang berlaku; token kedaluwarsa milik siapa pun sekalian dibersihkan.
    await query("DELETE FROM password_resets WHERE user_id = ? OR expires_at < NOW()", [user.id]);
    await query(
      "INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE))",
      [user.id, sha256(token), RESET_TOKEN_MINUTES]
    );

    // Tidak ditunggu: waktu respons sama untuk email terdaftar dan tidak terdaftar.
    sendPasswordResetEmail({ to: email, name: user.name, token, lang }).catch((error) =>
      console.error("Gagal mengirim email reset kata sandi:", error.message)
    );
  }

  res.json({ ok: true });
};

// Langkah 2: pasang kata sandi baru memakai token dari email.
export const resetPassword = async (req, res) => {
  const { token, password } = req.body;

  await withTransaction(async (db) => {
    const { rows } = await db.query(
      "SELECT user_id FROM password_resets WHERE token_hash = ? AND expires_at > NOW() FOR UPDATE",
      [sha256(token)]
    );
    if (rows.length === 0) throw badRequest("INVALID_RESET_TOKEN", "This reset link is invalid or has expired");

    const passwordHash = await bcrypt.hash(password, 10);
    // password_changed_at membuat semua token login lama otomatis tidak berlaku.
    await db.query("UPDATE users SET password_hash = ?, password_changed_at = NOW() WHERE id = ?", [
      passwordHash,
      rows[0].user_id,
    ]);
    await db.query("DELETE FROM password_resets WHERE user_id = ?", [rows[0].user_id]); // token sekali pakai
  });

  res.json({ ok: true });
};
