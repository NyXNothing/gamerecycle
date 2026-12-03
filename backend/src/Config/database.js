import mysql from "mysql2/promise";
import { env } from "./env.js";

// Kolom TINYINT(1) (is_active, on_pc, ...) dikembalikan sebagai true/false, bukan 1/0.
const typeCast = (field, next) => {
  if (field.type === "TINY" && field.length === 1) {
    const value = field.string();
    return value === null ? null : value === "1";
  }
  return next();
};

export const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.name,
  charset: "utf8mb4",
  timezone: "Z", // semua waktu disimpan & dibaca sebagai UTC
  decimalNumbers: true, // DECIMAL (rating, SUM) menjadi angka, bukan teks
  waitForConnections: true,
  connectionLimit: 10,
  typeCast,
});

// Setiap koneksi baru memakai zona waktu UTC, apa pun pengaturan server MySQL-nya.
pool.pool.on("connection", (connection) => connection.query("SET time_zone = '+00:00'"));

// Hasil query dibuat seragam: SELECT -> { rows }, INSERT/UPDATE/DELETE -> { rowCount, insertId }.
const toResult = ([result]) =>
  Array.isArray(result)
    ? { rows: result, rowCount: result.length }
    : { rows: [], rowCount: result.affectedRows, insertId: result.insertId };

// Pakai tanda tanya (?) untuk parameter agar aman dari SQL injection. Array pada `IN (?)` otomatis diperluas.
export const query = async (sql, params = []) => toResult(await pool.query(sql, params));

// Jalankan beberapa query sebagai satu transaksi: semua berhasil, atau semua dibatalkan.
export const withTransaction = async (work) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const db = { query: async (sql, params = []) => toResult(await connection.query(sql, params)) };
    const result = await work(db);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};
