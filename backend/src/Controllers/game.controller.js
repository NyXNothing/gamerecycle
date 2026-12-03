import { query } from "../Config/database.js";
import { notFound } from "../Utils/ApiError.js";
import { parseId } from "../Utils/params.js";
import { buildPagination, likePattern, readPagination, readText } from "../Utils/pagination.js";
import { GAME_SELECT, attachImages, listingSelect } from "../Services/queries.js";
import { clearCatalogCache, getRecommendations } from "../Services/recommendation.js";
import { deleteUploadedFiles, publicUrlOf } from "../Middlewares/upload.js";

// Nilai sort yang diizinkan -> potongan ORDER BY (tidak pernah memakai input mentah).
const SORT_OPTIONS = {
  popular: "g.ratings_count DESC",
  rating: "g.rating DESC, g.ratings_count DESC",
  newest: "g.release_year DESC, g.ratings_count DESC",
  price_asc: "g.reference_price ASC",
  price_desc: "g.reference_price DESC",
  name: "g.name ASC",
};
const PLATFORM_COLUMNS = { pc: "g.on_pc", console: "g.on_console", mobile: "g.on_mobile" };

// ---------- Publik ----------
export const listGames = async (req, res) => {
  const search = readText(req.query.search);
  const genre = readText(req.query.genre);
  const { platform, min_rating, max_price, sort } = req.query;
  const pagination = readPagination(req.query);

  const conditions = [];
  const params = [];

  if (search) {
    conditions.push("g.name LIKE ?");
    params.push(likePattern(search));
  }
  if (genre) {
    conditions.push("g.primary_genre = ?");
    params.push(genre);
  }
  if (PLATFORM_COLUMNS[platform]) conditions.push(`${PLATFORM_COLUMNS[platform]} = 1`);
  if (Number(min_rating) > 0) {
    conditions.push("g.rating >= ?");
    params.push(Number(min_rating));
  }
  if (Number(max_price) > 0) {
    conditions.push("g.reference_price <= ?");
    params.push(Number(max_price));
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const orderBy = SORT_OPTIONS[sort] ?? SORT_OPTIONS.popular;

  const [{ rows: items }, { rows: count }] = await Promise.all([
    query(`${GAME_SELECT} ${where} ORDER BY ${orderBy}, g.id LIMIT ${pagination.limit} OFFSET ${pagination.offset}`, params),
    query(`SELECT COUNT(*) AS total FROM games g ${where}`, params),
  ]);

  res.json({ items, pagination: buildPagination(pagination, count[0].total) });
};

// Pilihan filter untuk sidebar (genre + jumlah game, rentang harga).
export const getGameFilters = async (req, res) => {
  const [genres, range] = await Promise.all([
    query(`SELECT primary_genre AS name, COUNT(*) AS count FROM games GROUP BY primary_genre ORDER BY count DESC, name`),
    query(`SELECT MIN(reference_price) AS min_price, MAX(reference_price) AS max_price FROM games`),
  ]);
  res.json({ genres: genres.rows, ...range.rows[0] });
};

export const getGame = async (req, res) => {
  const gameId = parseId(req.params.id);

  const { rows } = await query(`${GAME_SELECT} WHERE g.id = ?`, [gameId]);
  if (rows.length === 0) throw notFound("GAME_NOT_FOUND", "Game not found");

  const offers = await query(`${listingSelect("available_listings")} WHERE l.game_id = ? ORDER BY l.price ASC`, [gameId]);

  // Catat game yang dilihat pengguna login, sebagai sinyal selera untuk rekomendasi.
  if (req.user) {
    await query("INSERT INTO game_views (user_id, game_id) VALUES (?, ?)", [req.user.id, gameId]);
  }

  res.json({ game: rows[0], offers: await attachImages(offers.rows) });
};

// "Mirip dengan game ini" (+ disesuaikan selera jika pengguna login).
export const getSimilarGames = async (req, res) => {
  const result = await getRecommendations({
    gameId: parseId(req.params.id),
    userId: req.user?.id,
    limit: 8,
  });
  res.json(result);
};

// "Untukmu": berdasarkan selera pengguna; tamu & pengguna baru mendapat game terpopuler.
export const getForYou = async (req, res) => {
  const result = await getRecommendations({ userId: req.user?.id, limit: 8 });
  res.json(result);
};

// ---------- Admin: tambah / ubah / hapus kaset game ----------
const toGameValues = (body, coverUrl) => [
  body.name,
  body.primary_genre,
  body.rating,
  body.release_year,
  body.metacritic ?? null,
  body.playtime,
  body.game_type ?? null,
  [body.on_pc, body.on_console, body.on_mobile].filter(Boolean).length, // platform_count
  body.on_pc,
  body.on_console,
  body.on_mobile,
  body.esrb_rating ?? null,
  body.reference_price,
  body.description ?? null,
  coverUrl,
];

const findGame = async (gameId) => {
  const { rows } = await query(`${GAME_SELECT} WHERE g.id = ?`, [gameId]);
  if (rows.length === 0) throw notFound("GAME_NOT_FOUND", "Game not found");
  return rows[0];
};

export const createGame = async (req, res) => {
  const coverUrl = req.file ? publicUrlOf(req.file) : null;
  const { insertId } = await query(
    `INSERT INTO games (name, primary_genre, rating, release_year, metacritic, playtime, game_type,
                        platform_count, on_pc, on_console, on_mobile, esrb_rating, reference_price,
                        description, cover_url)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    toGameValues(req.body, coverUrl)
  );
  clearCatalogCache();
  res.status(201).json({ game: await findGame(insertId) });
};

export const updateGame = async (req, res) => {
  const current = await findGame(parseId(req.params.id));

  // Tanpa file baru, cover lama dipertahankan.
  const newCover = req.file ? publicUrlOf(req.file) : null;
  const coverUrl = newCover ?? current.cover_url;

  await query(
    `UPDATE games SET name=?, primary_genre=?, rating=?, release_year=?, metacritic=?, playtime=?,
            game_type=?, platform_count=?, on_pc=?, on_console=?, on_mobile=?, esrb_rating=?,
            reference_price=?, description=?, cover_url=?
      WHERE id = ?`,
    [...toGameValues(req.body, coverUrl), current.id]
  );
  if (newCover && current.cover_url) await deleteUploadedFiles([current.cover_url]); // cover RAWG (URL luar) diabaikan
  clearCatalogCache();

  res.json({ game: await findGame(current.id) });
};

// Game yang masih punya listing tidak bisa dihapus (errorHandler -> 409 IN_USE).
export const deleteGame = async (req, res) => {
  const game = await findGame(parseId(req.params.id));
  await query("DELETE FROM games WHERE id = ?", [game.id]);
  if (game.cover_url) await deleteUploadedFiles([game.cover_url]);
  clearCatalogCache();
  res.status(204).end();
};
