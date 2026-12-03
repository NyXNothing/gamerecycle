// Dataset tidak punya gambar, jadi cover kaset dibuat dari genre + judul game.

const GENRE_COLORS = {
  Action: ["#ff5a4e", "#b3182e"],
  Adventure: ["#12b886", "#0b6e63"],
  Arcade: ["#ff9f1c", "#c4470c"],
  Casual: ["#4cc9f0", "#3a7bd5"],
  Card: ["#b5179e", "#560bad"],
  Educational: ["#80b918", "#2b9348"],
  Family: ["#ff70a6", "#d6336c"],
  Fighting: ["#e63946", "#6a040f"],
  Indie: ["#9d4edd", "#4a2c9a"],
  "Massively Multiplayer": ["#2ec4b6", "#1b5e8a"],
  Platformer: ["#f9c74f", "#e07a1f"],
  Puzzle: ["#3a86ff", "#7209b7"],
  Racing: ["#f94144", "#f3722c"],
  RPG: ["#7b2cbf", "#240046"],
  Shooter: ["#3d5a80", "#14213d"],
  Simulation: ["#43aa8b", "#277da1"],
  Sports: ["#90be6d", "#2a9d8f"],
  Strategy: ["#bc6c25", "#5f370e"],
};
const FALLBACK = ["#6c757d", "#212529"];

// Gambar RAWG aslinya besar (±1920 px). RAWG menyediakan versi yang sudah diperkecil lewat alamat /media/resize/.
export const thumbnailUrl = (url, width = 420) =>
  url?.startsWith("https://media.rawg.io/media/games/") ? url.replace("/media/games/", `/media/resize/${width}/-/games/`) : url;

export const hashText = (text = "") => {
  let hash = 0;
  for (const char of text) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash;
};

export const genreColors = (genre) => GENRE_COLORS[genre] ?? FALLBACK;

// Pola dekorasi label (garis, titik, atau lingkaran) dipilih dari hash judul.
export const labelPattern = (name) => {
  const pattern = hashText(name) % 3;
  if (pattern === 0) return "repeating-linear-gradient(135deg, rgba(255,255,255,.12) 0 6px, transparent 6px 14px)";
  if (pattern === 1) return "radial-gradient(rgba(255,255,255,.18) 2px, transparent 2.5px) 0 0 / 14px 14px";
  return "radial-gradient(circle at 85% 15%, rgba(255,255,255,.22) 0 22%, transparent 23%)";
};
