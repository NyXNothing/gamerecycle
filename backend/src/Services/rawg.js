import { env } from "../Config/env.js";

// Klien kecil untuk RAWG API (https://rawg.io/apidocs). Alamat dasar hanya diubah saat pengujian.
const API_BASE = process.env.RAWG_BASE_URL ?? "https://api.rawg.io/api";

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const rawgGet = async (path, params = {}, attempt = 1) => {
  if (!env.rawgApiKey) throw new Error("RAWG_API_KEY belum diisi di .env");

  const url = new URL(`${API_BASE}${path}`);
  url.search = new URLSearchParams({ key: env.rawgApiKey, ...params });

  const response = await fetch(url);
  if (response.status === 401 || response.status === 403) {
    throw new Error("API key ditolak RAWG (periksa RAWG_API_KEY atau batas kuota bulanan)");
  }
  if (response.status === 429 && attempt <= 3) {
    await sleep(5000 * attempt); // terlalu cepat: tunggu lalu coba lagi
    return rawgGet(path, params, attempt + 1);
  }
  if (!response.ok) throw new Error(`RAWG membalas ${response.status}`);
  return response.json();
};
