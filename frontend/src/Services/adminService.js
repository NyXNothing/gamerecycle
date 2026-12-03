import { api } from "@/Services/api";

export const getAdminStats = () => api.get("/admin/stats");

export const getListingsForReview = (status) => api.get("/admin/listings", { status });
export const reviewListing = (id, decision, note) => api.patch(`/admin/listings/${id}/review`, { decision, note });

export const getUsers = (params) => api.get("/admin/users", params);
export const setUserStatus = (id, isActive) => api.patch(`/admin/users/${id}/status`, { is_active: isActive });

export const createPlatform = (form) => api.post("/admin/platforms", form);
export const updatePlatform = (id, form) => api.put(`/admin/platforms/${id}`, form);
export const deletePlatform = (id) => api.delete(`/admin/platforms/${id}`);

export const createGame = (formData) => api.post("/admin/games", formData);
export const updateGame = (id, formData) => api.put(`/admin/games/${id}`, formData);
export const deleteGame = (id) => api.delete(`/admin/games/${id}`);

export const getAllWithdrawals = (status) => api.get("/admin/withdrawals", { status });
export const processWithdrawal = (id, action, admin_note) => api.patch(`/admin/withdrawals/${id}/process`, { action, admin_note });
