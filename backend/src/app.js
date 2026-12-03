import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./Config/env.js";
import { globalLimiter } from "./Middlewares/rateLimiter.js";
import { uploadPath } from "./Middlewares/upload.js";
import { errorHandler, notFoundHandler } from "./Middlewares/errorHandler.js";
import routes from "./Routes/index.js";

const app = express();

// Di belakang Docker/proxy, IP asli pengguna ada di header X-Forwarded-For.
app.set("trust proxy", 1);

app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      connectSrc: ["'self'", ...env.allowedOrigins],
    },
  },
}));

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (
      env.allowedOrigins.includes(origin) ||
      origin.endsWith(".gamerecycle.online") ||
      origin === "https://gamerecycle.online" ||
      origin.endsWith(".vercel.app")
    ) {
      return callback(null, true);
    }
    return callback(new Error("Not allowed by CORS"));
  },
  credentials: true,
}));

app.use(express.json({ limit: "100kb" }));

// Foto produk yang di-upload penjual.
app.use("/uploads", express.static(uploadPath, { maxAge: "7d" }));

// Setiap request ke /api dibatasi dulu sebelum diproses.
app.use("/api", globalLimiter, routes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
