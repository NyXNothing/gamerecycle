import { api } from "@/Services/api";

export const login = (email, password) => api.post("/auth/login", { email, password });
export const register = (name, email, password) => api.post("/auth/register", { name, email, password });
export const getMe = () => api.get("/auth/me");
export const forgotPassword = (email, lang) => api.post("/auth/forgot-password", { email, lang });
export const resetPassword = (token, password) => api.post("/auth/reset-password", { token, password });
