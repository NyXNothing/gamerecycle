import "dotenv/config";

const isProduction = process.env.NODE_ENV === "production";

// Di production, secret JWT wajib diisi agar token tidak bisa dipalsukan.
if (isProduction && !process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET wajib diisi saat NODE_ENV=production");
}
if (isProduction && !process.env.ADMIN_PASSWORD) {
  throw new Error("ADMIN_PASSWORD wajib diisi saat NODE_ENV=production");
}
if (isProduction && !process.env.ADMIN_EMAIL) {
  throw new Error("ADMIN_EMAIL wajib diisi saat NODE_ENV=production");
}

const smtpUser = process.env.SMTP_USER?.trim();
const smtpPort = Number(process.env.SMTP_PORT ?? 587);
const frontendUrl = process.env.FRONTEND_URL ?? "http://localhost:5173";
const allowedOrigins = frontendUrl.split(",").map((u) => u.trim()).filter(Boolean);

export const env = {
  isProduction,
  port: Number(process.env.PORT ?? 4000),

  // Koneksi MySQL (dipisah per bagian, jadi kata sandi boleh berisi simbol apa pun).
  db: {
    host: process.env.DB_HOST ?? "localhost",
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? "gamerecycle",
    password: process.env.DB_PASSWORD ?? "gamerecycle",
    name: process.env.DB_NAME ?? "gamerecycle",
  },

  jwtSecret: process.env.JWT_SECRET ?? (isProduction ? undefined : "dev-secret-ganti-di-production"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "7d",
  frontendUrl,
  allowedOrigins,
  publicUrl: allowedOrigins[0]?.replace(/\/$/, "") ?? "http://localhost:5173",
  uploadDir: process.env.UPLOAD_DIR ?? "uploads",

  // Biaya admin (pendapatan platform) dalam persen dari harga barang.
  adminFeePercent: Number(process.env.ADMIN_FEE_PERCENT ?? 5),

  // Data demo (akun & barang contoh) HANYA aktif jika SEED_DEMO=true. Jangan aktifkan di situs publik.
  seedDemo: process.env.SEED_DEMO === "true",
  // Akun Admin pertama, dibuat otomatis saat API pertama kali jalan.
  adminEmail: process.env.ADMIN_EMAIL?.trim().toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD,

  // RAWG: sumber data game (judul, genre, rating, cover). Kunci ini tidak pernah dikirim ke browser.
  rawgApiKey: process.env.RAWG_API_KEY?.trim(),
  rawgImportCount: Number(process.env.RAWG_IMPORT_COUNT ?? 2000),

  // Midtrans: payment gateway
  midtransServerKey: process.env.MIDTRANS_SERVER_KEY?.trim(),
  midtransClientKey: process.env.MIDTRANS_CLIENT_KEY?.trim(),
  midtransIsProduction: process.env.MIDTRANS_IS_PRODUCTION === "true",

  // Email (lupa kata sandi). Tanpa SMTP_HOST, email tidak terkirim.
  smtp: {
    host: process.env.SMTP_HOST?.trim(),
    port: smtpPort,
    secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : smtpPort === 465,
    user: smtpUser,
    pass: process.env.SMTP_PASS,
    from: process.env.MAIL_FROM?.trim() || (smtpUser ? `GameRecycle <${smtpUser}>` : "GameRecycle <no-reply@localhost>"),
  },
  // Khusus development: cetak tautan reset di log server jika SMTP belum diatur. Jangan aktifkan di situs publik.
  mailLogLinks: process.env.MAIL_LOG_LINKS === "true",
};
