import { Router } from "express";
import { authenticate } from "../Middlewares/authenticate.js";
import { checkoutLimiter, writeLimiter } from "../Middlewares/rateLimiter.js";
import { validate } from "../Middlewares/validate.js";
import { addToCartSchema, checkoutSchema, updateCartSchema, withdrawalSchema } from "../Validators/shop.validator.js";
import { storeSchema } from "../Validators/store.validator.js";
import { addToWishlist, listWishlist, removeFromWishlist } from "../Controllers/wishlist.controller.js";
import { addToCart, getCart, removeCartItem, updateCartItem } from "../Controllers/cart.controller.js";
import { checkout, confirmReceived, listMyOrders, midtransNotification, checkPaymentStatus } from "../Controllers/order.controller.js";
import { getMyStore, openStore, updateMyStore } from "../Controllers/store.controller.js";
import { getBalance, listMyWithdrawals, requestWithdrawal } from "../Controllers/withdrawal.controller.js";

// Fitur untuk user yang sudah login: wishlist, keranjang, pesanan, dan membuka toko.
const router = Router();
// Hanya path milik fitur ini yang diproteksi, sisanya dibiarkan jatuh ke 404.
router.use(["/wishlist", "/cart", "/orders", "/my-store", "/seller/withdrawals", "/seller/balance"], authenticate, writeLimiter);

router.get("/wishlist", listWishlist);
router.post("/wishlist/:gameId", addToWishlist);
router.delete("/wishlist/:gameId", removeFromWishlist);

router.get("/cart", getCart);
router.post("/cart", validate(addToCartSchema), addToCart);
router.patch("/cart/:listingId", validate(updateCartSchema), updateCartItem);
router.delete("/cart/:listingId", removeCartItem);

router.get("/orders", listMyOrders);
router.post("/orders/checkout", checkoutLimiter, validate(checkoutSchema), checkout);
router.get("/orders/:id/payment-status", authenticate, checkPaymentStatus);
router.patch("/orders/items/:itemId/received", confirmReceived);

// Midtrans webhook (TIDAK butuh auth, dipanggil server Midtrans)
router.post("/orders/midtrans-notification", midtransNotification);

router.get("/my-store", getMyStore);
router.post("/my-store", validate(storeSchema), openStore);
router.put("/my-store", validate(storeSchema), updateMyStore);

// Withdrawal routes (require store)
router.use("/seller", authenticate, (req, res, next) => {
  if (!req.user.storeId) throw { status: 403, code: "STORE_REQUIRED", message: "Open a store first" };
  next();
});
router.get("/seller/balance", getBalance);
router.get("/seller/withdrawals", listMyWithdrawals);
router.post("/seller/withdrawals", validate(withdrawalSchema), requestWithdrawal);

export default router;
