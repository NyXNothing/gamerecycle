import { api } from "@/Services/api";

export const getGames = (params) => api.get("/games", params);
export const getGameFilters = () => api.get("/games/filters");
export const getGame = (id) => api.get(`/games/${id}`);
export const getSimilarGames = (id) => api.get(`/games/${id}/recommendations`);
export const getForYou = () => api.get("/recommendations/for-you");

export const getPublicSettings = () => api.get("/settings");
export const getPlatforms = () => api.get("/platforms");
export const getListings = (params) => api.get("/listings", params);
export const getListing = (id) => api.get(`/listings/${id}`);
export const getStoreProfile = (id) => api.get(`/stores/${id}`);
