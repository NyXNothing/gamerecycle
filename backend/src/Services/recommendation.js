import { query } from "../Config/database.js";
import { GAME_SELECT } from "./queries.js";

// =====================================================================
//  Sistem rekomendasi (content-based, tanpa library tambahan)
//
//  Ada dua sumber sinyal:
//   (a) Atribut dataset  : genre, platform, rating, harga, tipe game
//   (b) Perilaku pengguna : game yang sedang dilihat + selera dari
//                           wishlist, keranjang, pembelian, dan riwayat lihat
//
//  Skor akhir = 90% relevansi + 10% popularitas (rating yang sudah dikoreksi jumlah voter).
//  Jika (a) dan (b) ada bersamaan: relevansi = 70% mirip game dilihat + 30% cocok selera.
// =====================================================================

const SIMILARITY_WEIGHTS = { genre: 0.35, platform: 0.2, rating: 0.2, price: 0.15, type: 0.1 };
const TASTE_WEIGHTS = { genre: 0.45, platform: 0.2, rating: 0.2, price: 0.15 };
const SIGNAL_STRENGTH = { purchase: 4, wishlist: 3, cart: 2, view: 1 };
const PLATFORMS = ["pc", "console", "mobile"];

// ---------- Katalog di memori (1000 game, dimuat sekali per menit) ----------
let catalogCache = { games: null, loadedAt: 0 };

const loadCatalog = async () => {
  const isFresh = catalogCache.games && Date.now() - catalogCache.loadedAt < 60_000;
  if (isFresh) return catalogCache.games;

  const { rows } = await query(
    `SELECT id, primary_genre, rating, ratings_count, reference_price,
            game_type, on_pc, on_console, on_mobile
       FROM games`
  );
  catalogCache = { games: rows, loadedAt: Date.now() };
  return rows;
};

// Panggil setelah Admin menambah/mengubah/menghapus game.
export const clearCatalogCache = () => {
  catalogCache = { games: null, loadedAt: 0 };
};

// ---------- Fungsi hitung kecocokan ----------
const platformsOf = (game) => PLATFORMS.filter((name) => game[`on_${name}`]);
const closeness = (a, b, range) => 1 - Math.min(1, Math.abs(a - b) / range); // 1 = sama persis
const weightedSum = (parts, weights) =>
  Object.entries(weights).reduce((sum, [key, weight]) => sum + parts[key] * weight, 0);

// Rating Bayesian: game dengan 3 voter dan rating 5.0 tidak mengalahkan game dengan 800 voter.
const popularity = (game) =>
  (game.rating * game.ratings_count + 3.5 * 50) / (game.ratings_count + 50) / 5;

// Seberapa mirip dua game (masing-masing komponen bernilai 0..1).
const compareGames = (source, candidate) => {
  const sourcePlatforms = platformsOf(source);
  const candidatePlatforms = platformsOf(candidate);
  const shared = sourcePlatforms.filter((name) => candidatePlatforms.includes(name)).length;
  const total = new Set([...sourcePlatforms, ...candidatePlatforms]).size || 1;

  return {
    genre: source.primary_genre === candidate.primary_genre ? 1 : 0,
    platform: shared / total,
    rating: closeness(source.rating, candidate.rating, 2),
    price: closeness(
      source.reference_price,
      candidate.reference_price,
      Math.max(source.reference_price, candidate.reference_price)
    ),
    type: source.game_type && source.game_type === candidate.game_type ? 1 : 0,
  };
};

// ---------- Profil selera pengguna ----------
const buildTasteProfile = async (userId, catalog) => {
  const { rows } = await query(
    `SELECT game_id, 'wishlist' AS kind FROM wishlist_items WHERE user_id = ?
     UNION ALL
     SELECT l.game_id, 'purchase'
       FROM order_items oi
       JOIN orders o   ON o.id = oi.order_id
       JOIN listings l ON l.id = oi.listing_id
      WHERE o.buyer_id = ? AND l.game_id IS NOT NULL
     UNION ALL
     SELECT l.game_id, 'cart'
       FROM cart_items c JOIN listings l ON l.id = c.listing_id
      WHERE c.user_id = ? AND l.game_id IS NOT NULL
     UNION ALL
     (SELECT game_id, 'view' FROM game_views WHERE user_id = ? ORDER BY viewed_at DESC, id DESC LIMIT 30)`,
    [userId, userId, userId, userId]
  );
  if (rows.length === 0) return null;

  const gamesById = new Map(catalog.map((game) => [game.id, game]));
  const profile = {
    genreWeight: {},
    platformWeight: { pc: 0, console: 0, mobile: 0 },
    ratingSum: 0,
    priceSum: 0,
    totalWeight: 0,
    ownedIds: new Set(), // sudah dibeli / masuk wishlist -> tidak direkomendasikan lagi
  };

  for (const { game_id, kind } of rows) {
    const game = gamesById.get(game_id);
    if (!game) continue;

    const weight = SIGNAL_STRENGTH[kind];
    profile.genreWeight[game.primary_genre] = (profile.genreWeight[game.primary_genre] ?? 0) + weight;
    platformsOf(game).forEach((name) => (profile.platformWeight[name] += weight));
    profile.ratingSum += game.rating * weight;
    profile.priceSum += game.reference_price * weight;
    profile.totalWeight += weight;
    if (kind === "purchase" || kind === "wishlist") profile.ownedIds.add(game_id);
  }

  if (profile.totalWeight === 0) return null;
  profile.avgRating = profile.ratingSum / profile.totalWeight;
  profile.avgPrice = profile.priceSum / profile.totalWeight;
  profile.maxGenreWeight = Math.max(...Object.values(profile.genreWeight));
  profile.maxPlatformWeight = Math.max(...Object.values(profile.platformWeight));
  return profile;
};

// Seberapa cocok sebuah game dengan selera pengguna (komponen bernilai 0..1).
const compareToTaste = (profile, game) => ({
  genre: (profile.genreWeight[game.primary_genre] ?? 0) / profile.maxGenreWeight,
  platform: Math.max(...platformsOf(game).map((name) => profile.platformWeight[name] / profile.maxPlatformWeight), 0),
  rating: closeness(profile.avgRating, game.rating, 2),
  price: closeness(profile.avgPrice, game.reference_price, Math.max(profile.avgPrice, game.reference_price)),
});

// Alasan singkat (kode) yang diterjemahkan frontend menjadi "Kenapa direkomendasikan?".
const explain = (similarity, taste) => {
  const reasons = [];
  if (similarity?.genre === 1) reasons.push("same_genre");
  else if (taste?.genre >= 0.6) reasons.push("matches_taste");
  if (similarity?.platform === 1 || taste?.platform >= 0.8) reasons.push("same_platform");
  if ((similarity?.rating ?? taste?.rating ?? 0) >= 0.85) reasons.push("similar_rating");
  if ((similarity?.price ?? taste?.price ?? 0) >= 0.8) reasons.push("similar_price");
  return reasons.length ? reasons.slice(0, 3) : ["top_rated"];
};

// ---------- Fungsi utama ----------
// gameId  : game yang sedang dilihat (opsional)
// userId  : pengguna yang login (opsional)
// Tanpa keduanya -> daftar game terpopuler (untuk tamu / pengguna baru).
export const getRecommendations = async ({ gameId = null, userId = null, limit = 8 }) => {
  const catalog = await loadCatalog();
  const source = gameId ? catalog.find((game) => game.id === gameId) : null;
  const profile = userId ? await buildTasteProfile(userId, catalog) : null;

  const ranked = catalog
    .filter((game) => game.id !== gameId && !profile?.ownedIds.has(game.id))
    .map((candidate) => {
      const similarity = source ? compareGames(source, candidate) : null;
      const taste = profile ? compareToTaste(profile, candidate) : null;

      let relevance = 0;
      if (similarity && taste) {
        relevance = 0.7 * weightedSum(similarity, SIMILARITY_WEIGHTS) + 0.3 * weightedSum(taste, TASTE_WEIGHTS);
      } else if (similarity) {
        relevance = weightedSum(similarity, SIMILARITY_WEIGHTS);
      } else if (taste) {
        relevance = weightedSum(taste, TASTE_WEIGHTS);
      }

      return {
        id: candidate.id,
        score: 0.9 * relevance + 0.1 * popularity(candidate),
        reasons: explain(similarity, taste),
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  const personalized = Boolean(source || profile);
  if (ranked.length === 0) return { personalized, items: [] };

  // Ambil data lengkap game (harga termurah, jumlah penawaran, dll) sesuai urutan peringkat.
  const ids = ranked.map((item) => item.id);
  const { rows } = await query(`${GAME_SELECT} WHERE g.id IN (?)`, [ids]);
  const gamesById = new Map(rows.map((game) => [game.id, game]));

  const items = ranked.map((item) => ({ ...gamesById.get(item.id), reasons: item.reasons }));
  return { personalized, items };
};
