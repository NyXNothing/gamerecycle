import { forbidden } from "../Utils/ApiError.js";

// Contoh: router.use(authorize("admin")) -> hanya Admin yang boleh lewat.
export const authorize =
  (...allowedRoles) =>
  (req, res, next) => {
    if (!req.user) return forbidden("AUTH_REQUIRED", "Please log in first");
    if (!allowedRoles.includes(req.user.role)) throw forbidden("ROLE_FORBIDDEN", "Admin only");
    next();
  };

// Hanya user yang sudah membuka toko yang boleh mengelola barang dagangan.
export const requireStore = (req, res, next) => {
  if (!req.user) return forbidden("AUTH_REQUIRED", "Please log in first");
  if (!req.user.storeId) throw forbidden("STORE_REQUIRED", "Open a store first");
  next();
};
