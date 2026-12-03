import { Router } from "express";
import { authenticate } from "../Middlewares/authenticate.js";
import { requireStore } from "../Middlewares/authorize.js";
import { uploadLimiter, writeLimiter } from "../Middlewares/rateLimiter.js";
import { uploadListingPhotos } from "../Middlewares/upload.js";
import { validate } from "../Middlewares/validate.js";
import { listingSchema } from "../Validators/listing.validator.js";
import {
  archiveListing, createListing, getSummary, listIncomingOrders,
  listMyListings, markShipped, updateListing,
} from "../Controllers/seller.controller.js";

// Hanya untuk user yang sudah punya toko.
const router = Router();
router.use(authenticate, requireStore, writeLimiter);

router.get("/summary", getSummary);

router.get("/listings", listMyListings);
router.post("/listings", uploadLimiter, ...uploadListingPhotos, validate(listingSchema), createListing);
router.put("/listings/:id", uploadLimiter, ...uploadListingPhotos, validate(listingSchema), updateListing);
router.delete("/listings/:id", archiveListing);

router.get("/orders", listIncomingOrders);
router.patch("/orders/items/:itemId/ship", markShipped);

export default router;
