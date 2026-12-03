import { Router } from "express";
import { query } from "../Config/database.js";

const router = Router();

// Cek apakah API & database hidup. Dipakai Docker (healthcheck) dan monitoring.
router.get("/health", async (req, res) => {
  let database = "up";
  try {
    await query("SELECT 1");
  } catch {
    database = "down";
  }

  res.status(database === "up" ? 200 : 503).json({
    status: database === "up" ? "ok" : "degraded",
    database,
    uptime_seconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// Cek sisa jatah request milik pemanggil (berdasarkan batas umum 300 request/menit).
router.get("/limit-status", (req, res) => {
  const { limit, remaining, resetTime } = req.rateLimit;
  res.json({
    limit,
    remaining,
    resets_in_seconds: Math.max(0, Math.ceil((resetTime - Date.now()) / 1000)),
  });
});

export default router;
