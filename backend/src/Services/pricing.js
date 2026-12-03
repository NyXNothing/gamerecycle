import { env } from "../Config/env.js";

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const roundTo = (value, step) => Math.round(value / step) * step;

// Angka 0..1 yang selalu sama untuk nama yang sama (agar harga tidak berubah-ubah).
const stableNoise = (text) => {
  let hash = 0;
  for (const char of text) hash = (hash * 31 + char.charCodeAt(0)) % 1000;
  return hash / 1000;
};

// Dataset tidak punya kolom harga, jadi harga acuan (IDR) diperkirakan dari
// kualitas (rating + metacritic) dan usia game. Hasilnya kisaran Rp 25.000 - Rp 899.000.
export const estimateReferencePrice = ({ name, rating, metacritic, release_year }) => {
  const critic = metacritic ? metacritic / 100 : rating / 5;
  const quality = (rating / 5 + critic) / 2;

  const base = 70_000 + 330_000 * quality ** 3;
  const age = new Date().getFullYear() - release_year;
  const recency = age <= 2 ? 1.25 : age <= 5 ? 1 : 0.8;
  const variation = 0.9 + stableNoise(name) * 0.2; // +-10%

  return clamp(roundTo(base * recency * variation, 5000), 25_000, 899_000);
};

// Biaya admin = pendapatan platform. Dipotong dari hasil penjualan penjual,
// jadi pembeli tidak membayar lebih dari harga yang tertera.
export const calculateAdminFee = (amount) => Math.round((amount * env.adminFeePercent) / 100);
