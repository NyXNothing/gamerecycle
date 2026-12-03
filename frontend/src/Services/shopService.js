import { api } from "@/Services/api";

export const getWishlist = () => api.get("/wishlist");
export const addToWishlist = (gameId) => api.post(`/wishlist/${gameId}`);
export const removeFromWishlist = (gameId) => api.delete(`/wishlist/${gameId}`);

export const getCart = () => api.get("/cart");
export const addToCart = (listingId, quantity = 1) => api.post("/cart", { listing_id: listingId, quantity });
export const updateCartItem = (listingId, quantity) => api.patch(`/cart/${listingId}`, { quantity });
export const removeCartItem = (listingId) => api.delete(`/cart/${listingId}`);

export const checkout = (form) => api.post("/orders/checkout", form);
export const getOrders = () => api.get("/orders");
export const getOrderPaymentStatus = (orderId) => api.get(`/orders/${orderId}/payment-status`);
export const confirmReceived = (itemId) => api.patch(`/orders/items/${itemId}/received`);

export const openStore = (form) => api.post("/my-store", form);
export const getMyStore = () => api.get("/my-store");
export const updateMyStore = (form) => api.put("/my-store", form);

// Withdrawal services
export const getBalance = () => api.get("/seller/balance");
export const getWithdrawals = () => api.get("/seller/withdrawals");
export const requestWithdrawal = (form) => api.post("/seller/withdrawals", form);
