import jwt from "jsonwebtoken";
import { env } from "../Config/env.js";
import { query } from "../Config/database.js";
import { ApiError, unauthorized } from "../Utils/ApiError.js";

const readToken = (req) => {
  const header = req.headers.authorization ?? "";
  return header.startsWith("Bearer ") ? header.slice(7) : null;
};

// Cek token, lalu ambil data user terbaru dari database.
// Dicek ke database setiap request supaya user yang di-suspend langsung kehilangan akses.
const loadUserFromToken = async (token) => {
  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"] });
  } catch {
    throw unauthorized("TOKEN_INVALID", "Session expired, please log in again");
  }

  const { rows } = await query(
    `SELECT u.id, u.name, u.email, u.role, u.is_active, u.password_changed_at, s.id AS store_id
       FROM users u
       LEFT JOIN stores s ON s.owner_id = u.id
      WHERE u.id = ?`,
    [payload.sub]
  );
  const user = rows[0];

  if (!user) throw unauthorized("TOKEN_INVALID", "Account not found");
  if (!user.is_active) throw new ApiError(403, "ACCOUNT_SUSPENDED", "This account is suspended");

  // Kata sandi diganti setelah token ini dibuat -> token lama tidak berlaku lagi.
  const changedAt = user.password_changed_at ? Math.floor(user.password_changed_at.getTime() / 1000) : 0;
  if (payload.iat < changedAt) throw unauthorized("TOKEN_INVALID", "Session expired, please log in again");

  return { id: user.id, name: user.name, email: user.email, role: user.role, storeId: user.store_id };
};

// Wajib login.
export const authenticate = async (req, res, next) => {
  const token = readToken(req);
  if (!token) throw unauthorized();
  req.user = await loadUserFromToken(token);
  next();
};

// Boleh login boleh tidak (contoh: halaman detail game, rekomendasi untuk tamu).
export const optionalAuthenticate = async (req, res, next) => {
  const token = readToken(req);
  if (token) req.user = await loadUserFromToken(token);
  next();
};
