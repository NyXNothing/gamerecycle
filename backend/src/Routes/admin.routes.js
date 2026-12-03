import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../Middlewares/authenticate.js";
import { authorize } from "../Middlewares/authorize.js";
import { uploadLimiter, writeLimiter } from "../Middlewares/rateLimiter.js";
import { uploadGameCover, uploadPlatformImage } from "../Middlewares/upload.js";
import { validate } from "../Middlewares/validate.js";
import { gameSchema, platformSchema, reviewSchema, userStatusSchema } from "../Validators/admin.validator.js";
import { getStats, listListingsForReview, listUsers, reviewListing, setUserStatus } from "../Controllers/admin.controller.js";
import { listAllWithdrawals, processWithdrawal } from "../Controllers/withdrawal.controller.js";
import { createPlatform, deletePlatform, updatePlatform } from "../Controllers/platform.controller.js";
import { createGame, deleteGame, updateGame } from "../Controllers/game.controller.js";

// Semua endpoint di sini hanya untuk role Admin.
const router = Router();
router.use(authenticate, authorize("admin"), writeLimiter);

router.get("/stats", getStats);

// Cek kelayakan barang yang dijual user
router.get("/listings", listListingsForReview);
router.patch("/listings/:id/review", validate(reviewSchema), reviewListing);

// Kelola user
router.get("/users", listUsers);
router.patch("/users/:id/status", validate(userStatusSchema), setUserStatus);

// Jenis console terbaru
router.post("/platforms", uploadLimiter, ...uploadPlatformImage, validate(platformSchema), createPlatform);
router.put("/platforms/:id", uploadLimiter, ...uploadPlatformImage, validate(platformSchema), updatePlatform);
router.delete("/platforms/:id", deletePlatform);

// Kaset game terbaru
router.post("/games", uploadLimiter, ...uploadGameCover, validate(gameSchema), createGame);
router.put("/games/:id", uploadLimiter, ...uploadGameCover, validate(gameSchema), updateGame);
router.delete("/games/:id", deleteGame);

// Withdrawal management
router.get("/withdrawals", listAllWithdrawals);
router.patch("/withdrawals/:id/process", validate(z.object({ action: z.enum(["approve", "reject"]), admin_note: z.string().max(500).optional() })), processWithdrawal);

export default router;
