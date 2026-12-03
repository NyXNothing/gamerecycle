// Mengisi katalog game dari RAWG API (judul, genre, rating, platform, tipe, ESRB, cover).
//
//   docker compose exec api node src/Database/importRawg.js --count=2000
//   docker compose exec api node src/Database/importRawg.js --count=500 --details=100
//
// Opsi:  --count=N      jumlah game terpopuler yang diambil (default RAWG_IMPORT_COUNT, 2000; 40 game per request)
//        --details=N    ambil juga deskripsi untuk N game (1 request per game, jadi lebih lambat)
//        --platforms=   id platform induk RAWG, pisahkan koma (default: PC, PlayStation, Xbox, Nintendo, iOS, Android)
//
// Aman dijalankan berulang: game yang sudah ada diperbarui (rating dll), harga & cover unggahan Admin tidak ditimpa.

import { pathToFileURL } from "node:url";
import { env } from "../Config/env.js";
import { pool, query } from "../Config/database.js";
import { estimateReferencePrice } from "../Services/pricing.js";
import { rawgGet, sleep } from "../Services/rawg.js";

const DEFAULT_PLATFORMS = "1,2,3,7,4,8"; // PC, PlayStation, Xbox, Nintendo, iOS, Android
const PAGE_SIZE = 40; // maksimum RAWG
const DELAY_MS = 250;

// Slug platform induk RAWG -> kategori di GameRecycle.
const PC_SLUGS = new Set(["pc", "mac", "linux"]);
const CONSOLE_SLUGS = new Set(["playstation", "xbox", "nintendo", "sega", "atari", "3do", "neo-geo"]);
const MOBILE_SLUGS = new Set(["ios", "android"]);

const MULTI_TAGS = ["multiplayer", "co-op", "online co-op", "local co-op", "pvp", "online pvp", "local multiplayer", "cooperative"];

// Ubah satu hasil RAWG menjadi baris tabel games. Mengembalikan null jika game tidak cocok dipakai.
export const mapRawgGame = (raw) => {
  const slugs = (raw.parent_platforms ?? []).map((item) => item.platform.slug);
  const on_pc = slugs.some((slug) => PC_SLUGS.has(slug));
  const on_console = slugs.some((slug) => CONSOLE_SLUGS.has(slug));
  const on_mobile = slugs.some((slug) => MOBILE_SLUGS.has(slug));
  const releaseYear = Number(raw.released?.slice(0, 4));

  // Tanpa platform yang kita jual, atau belum punya tanggal rilis (TBA): dilewati.
  if (!raw.name || !(on_pc || on_console || on_mobile) || !releaseYear) return null;

  const tags = new Set((raw.tags ?? []).map((tag) => tag.name.toLowerCase()));
  const single = tags.has("singleplayer");
  const multi = MULTI_TAGS.some((tag) => tags.has(tag));
  const rating = Math.min(5, Math.max(0, Number(raw.rating) || 0));
  const name = raw.name.trim().slice(0, 200);
  const metacritic = Number.isFinite(raw.metacritic) ? Math.round(raw.metacritic) : null;

  return {
    rawg_id: raw.id,
    name,
    primary_genre: raw.genres?.[0]?.name?.slice(0, 50) ?? "Other",
    rating: Math.round(rating * 100) / 100,
    ratings_count: Number(raw.ratings_count) || 0,
    release_year: releaseYear,
    metacritic,
    playtime: Number(raw.playtime) || 0,
    genre_count: Math.max(1, raw.genres?.length ?? 1),
    game_type: single && multi ? "Both" : multi ? "Multiplayer" : single ? "Singleplayer" : null,
    platform_count: Math.max(1, raw.platforms?.length ?? 1),
    on_pc,
    on_console,
    on_mobile,
    esrb_rating: raw.esrb_rating?.name?.slice(0, 30) ?? null,
    cover_url: raw.background_image?.slice(0, 500) ?? null,
    reference_price: estimateReferencePrice({ name, rating, metacritic, release_year: releaseYear }),
  };
};

// Perbarui game yang sudah ada. Nama, harga, dan cover unggahan Admin dibiarkan; cover RAWG ikut diperbarui.
const updateFromRawg = (id, game) =>
  query(
    `UPDATE games
        SET rawg_id = ?, primary_genre = ?, rating = ?, ratings_count = ?, metacritic = ?, playtime = ?,
            genre_count = ?, game_type = ?, platform_count = ?, on_pc = ?, on_console = ?, on_mobile = ?,
            esrb_rating = ?,
            cover_url = CASE WHEN cover_url IS NULL OR cover_url LIKE 'https://media.rawg.io/%' THEN ? ELSE cover_url END
      WHERE id = ?`,
    [game.rawg_id, game.primary_genre, game.rating, game.ratings_count, game.metacritic, game.playtime,
     game.genre_count, game.game_type, game.platform_count, game.on_pc, game.on_console, game.on_mobile,
     game.esrb_rating, game.cover_url, id]
  );

const insertGame = (game, name) =>
  query(
    `INSERT INTO games (rawg_id, name, primary_genre, rating, ratings_count, release_year, metacritic, playtime,
                        genre_count, game_type, platform_count, on_pc, on_console, on_mobile, esrb_rating,
                        reference_price, cover_url)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [game.rawg_id, name, game.primary_genre, game.rating, game.ratings_count, game.release_year, game.metacritic,
     game.playtime, game.genre_count, game.game_type, game.platform_count, game.on_pc, game.on_console,
     game.on_mobile, game.esrb_rating, game.reference_price, game.cover_url]
  );

export const importFromRawg = async ({ count = env.rawgImportCount, platforms = DEFAULT_PLATFORMS, details = 0, log = console.log } = {}) => {
  const stats = { inserted: 0, updated: 0, skipped: 0, described: 0 };

  const { rows: existing } = await query("SELECT id, rawg_id, name, release_year FROM games");
  const byRawgId = new Map(existing.filter((game) => game.rawg_id).map((game) => [game.rawg_id, game]));
  const byName = new Map(existing.map((game) => [game.name.toLowerCase(), game]));

  let seen = 0;
  for (let page = 1; seen < count; page++) {
    const data = await rawgGet("/games", { page, page_size: PAGE_SIZE, ordering: "-added", parent_platforms: platforms });

    for (const raw of data.results ?? []) {
      if (seen >= count) break;
      seen++;

      const game = mapRawgGame(raw);
      if (!game) {
        stats.skipped++;
        continue;
      }

      // 1. Sudah pernah diimpor dari RAWG -> perbarui.
      const known = byRawgId.get(game.rawg_id);
      if (known) {
        await updateFromRawg(known.id, game);
        stats.updated++;
        continue;
      }

      // 2. Nama sama dengan game lama (mis. dari CSV) dan tahunnya berdekatan -> dianggap game yang sama.
      const sameName = byName.get(game.name.toLowerCase());
      if (sameName && !sameName.rawg_id && Math.abs((sameName.release_year ?? game.release_year) - game.release_year) <= 1) {
        await updateFromRawg(sameName.id, game);
        sameName.rawg_id = game.rawg_id;
        byRawgId.set(game.rawg_id, sameName);
        stats.updated++;
        continue;
      }

      // 3. Nama bentrok dengan game lain (mis. dua game bernama "Prey") -> tambahkan tahun rilis.
      let name = game.name;
      if (sameName) {
        name = `${game.name} (${game.release_year})`.slice(0, 200);
        if (byName.has(name.toLowerCase())) {
          stats.skipped++;
          continue;
        }
      }

      try {
        const { insertId } = await insertGame(game, name);
        const row = { id: insertId, rawg_id: game.rawg_id, name, release_year: game.release_year };
        byName.set(name.toLowerCase(), row);
        byRawgId.set(game.rawg_id, row);
        stats.inserted++;
      } catch (error) {
        if (error.code !== "ER_DUP_ENTRY") throw error; // nama beda aksen/huruf besar dianggap kembar oleh MySQL
        stats.skipped++;
      }
    }

    log(`  halaman ${page}: ${stats.inserted} baru, ${stats.updated} diperbarui, ${stats.skipped} dilewati`);
    if (!data.next) break;
    await sleep(DELAY_MS);
  }

  // Deskripsi hanya ada di endpoint detail (1 request per game), jadi opsional.
  if (details > 0) {
    const { rows } = await query(
      "SELECT id, rawg_id FROM games WHERE rawg_id IS NOT NULL AND description IS NULL ORDER BY ratings_count DESC LIMIT ?",
      [details]
    );
    for (const game of rows) {
      const detail = await rawgGet(`/games/${game.rawg_id}`);
      const text = detail.description_raw?.trim();
      if (text) {
        await query("UPDATE games SET description = ? WHERE id = ?", [text.slice(0, 2000), game.id]);
        stats.described++;
      }
      await sleep(DELAY_MS);
    }
  }

  return stats;
};

// ---------- Dijalankan langsung dari terminal ----------
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const valueOf = (name) => process.argv.slice(2).find((arg) => arg.startsWith(`--${name}=`))?.split("=")[1];

  try {
    const stats = await importFromRawg({
      count: Number(valueOf("count") ?? env.rawgImportCount),
      details: Number(valueOf("details") ?? 0),
      platforms: valueOf("platforms") ?? DEFAULT_PLATFORMS,
    });
    console.log(`\nSelesai: ${stats.inserted} game baru, ${stats.updated} diperbarui, ${stats.skipped} dilewati, ${stats.described} deskripsi diisi.`);
  } catch (error) {
    console.error(`\nBerhenti: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}
