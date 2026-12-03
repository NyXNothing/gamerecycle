import { api } from "@/Services/api";

export const getSellerSummary = () => api.get("/seller/summary");
export const getMyListings = () => api.get("/seller/listings");
export const createListing = (formData) => api.post("/seller/listings", formData);
export const updateListing = (id, formData) => api.put(`/seller/listings/${id}`, formData);
export const archiveListing = (id) => api.delete(`/seller/listings/${id}`);
export const getIncomingOrders = () => api.get("/seller/orders");
export const markShipped = (itemId) => api.patch(`/seller/orders/items/${itemId}/ship`);

// Withdrawal services
export const getBalance = () => api.get("/seller/balance");
export const getWithdrawals = () => api.get("/seller/withdrawals");
export const requestWithdrawal = (form) => api.post("/seller/withdrawals", form);
