import { Router } from "express";
import { env } from "../Config/env.js";
import { optionalAuthenticate } from "../Middlewares/authenticate.js";
import { getForYou, getGame, getGameFilters, getSimilarGames, listGames } from "../Controllers/game.controller.js";
import { listPlatforms } from "../Controllers/platform.controller.js";
import { getListing, listListings } from "../Controllers/listing.controller.js";
import { getStoreProfile } from "../Controllers/store.controller.js";

// Semua endpoint di sini bisa dibuka tanpa login (login hanya membuat rekomendasi lebih personal).
const router = Router();

router.get("/games", listGames);
router.get("/games/filters", getGameFilters);
router.get("/games/:id", optionalAuthenticate, getGame);
router.get("/games/:id/recommendations", optionalAuthenticate, getSimilarGames);
router.get("/recommendations/for-you", optionalAuthenticate, getForYou);

// Info publik: penjual perlu tahu berapa biaya admin sebelum memasang harga.
router.get("/settings", (req, res) => res.json({ admin_fee_percent: env.adminFeePercent }));

router.get("/platforms", listPlatforms);
router.get("/listings", listListings);
router.get("/listings/:id", getListing);
router.get("/stores/:id", getStoreProfile);

export default router;
