import rateLimit, { ipKeyGenerator } from "express-rate-limit";

// Pembatas request: mencegah spam / brute force supaya server tidak penuh.
// Kunci pembatas = id user (jika sudah login), kalau belum maka alamat IP.
// Catatan: penyimpanan hitungan ada di memori server (cukup untuk 1 instance API).
// Jika API dijalankan di banyak server, ganti store-nya dengan Redis.

const keyByUserOrIp = (req) => (req.user ? `user:${req.user.id}` : ipKeyGenerator(req.ip));

const tooManyRequests = (req, res) => {
  const retryAfter = Math.max(1, Math.ceil((req.rateLimit.resetTime - Date.now()) / 1000));
  res.status(429).json({
    error: {
      code: "RATE_LIMITED",
      message: `Too many requests. Try again in ${retryAfter} seconds.`,
      details: { retry_after: retryAfter },
    },
  });
};

const createLimiter = (options) =>
  rateLimit({
    standardHeaders: "draft-7", // header RateLimit-* dikirim di setiap response
    legacyHeaders: false,
    keyGenerator: keyByUserOrIp,
    handler: tooManyRequests,
    ...options,
  });

// Batas umum untuk semua endpoint: 300 request per menit per alamat IP.
// Dihitung per IP (login belum diketahui di tahap ini) dan banyak pengguna berbagi satu IP (seluler, kampus, kantor),
// jadi angkanya dibuat longgar. Pembatas ketat ada di aksi tulis, login, upload, dan checkout.
export const globalLimiter = createLimiter({ windowMs: 60 * 1000, limit: 300 });

// Login & register: 10 percobaan gagal per 15 menit (login berhasil tidak dihitung).
export const authLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
});

// Permintaan email lupa kata sandi: 5 per 15 menit (mencegah spam ke kotak masuk orang lain).
export const forgotPasswordLimiter = createLimiter({ windowMs: 15 * 60 * 1000, limit: 5 });

// Aksi yang mengubah data (POST/PUT/PATCH/DELETE): 40 per menit.
export const writeLimiter = createLimiter({
  windowMs: 60 * 1000,
  limit: 40,
  skip: (req) => req.method === "GET",
});

// Upload foto lebih berat, jadi batasnya lebih kecil: 10 per menit.
export const uploadLimiter = createLimiter({ windowMs: 60 * 1000, limit: 10 });

// Checkout: 5 per menit.
export const checkoutLimiter = createLimiter({ windowMs: 60 * 1000, limit: 5 });
