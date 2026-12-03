// Mengisi cover game dari RAWG API (https://rawg.io/apidocs).
//
//   docker compose exec api node src/Database/importCovers.js --dry-run --limit=20   # uji coba, tidak menyimpan
//   docker compose exec api node src/Database/importCovers.js                        # isi semua game yang belum punya cover
//
// Opsi:  --dry-run  tampilkan hasil tanpa menyimpan     --limit=N  hanya N game (yang terpopuler dulu)
//        --force    ganti juga cover yang sebelumnya dari RAWG (cover upload Admin tidak pernah ditimpa)
//
// Cover disimpan sebagai URL gambar RAWG (tidak diunduh). Wajib menampilkan tautan atribusi ke RAWG (sudah ada di footer).

import { env } from "../Config/env.js";
import { pool, query } from "../Config/database.js";
import { rawgGet, sleep } from "../Services/rawg.js";

const args = process.argv.slice(2);
const hasFlag = (name) => args.includes(`--${name}`);
const valueOf = (name) => args.find((arg) => arg.startsWith(`--${name}=`))?.split("=")[1];

const dryRun = hasFlag("dry-run");
const force = hasFlag("force");
const limit = Number(valueOf("limit") ?? 0);
const DELAY_MS = 250; // ±4 request/detik, jauh di bawah batas wajar

if (!env.rawgApiKey) {
  console.error("RAWG_API_KEY belum diisi di .env");
  process.exit(1);
}

// ---------- Pencocokan judul ----------
const tokensOf = (title) =>
  new Set(
    title
      .replace(/\(\d{4}\)/g, " ") // "DOOM (2016)" -> "DOOM": tahun dalam kurung bukan bagian nama
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") // buang aksen
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .split(" ")
      .filter((word) => word && !["the", "a", "an"].includes(word))
  );

// Nomor seri (3, IV, II) harus sama persis: "Life is Strange 2" bukan "Life is Strange", "Hades" bukan "Hades II".
const seriesNumbers = (tokens) => [...tokens].filter((word) => /^(\d+|ii|iii|iv|v|vi|vii|viii|ix|x)$/.test(word)).sort().join(",");

// Skor 0..1: seberapa mirip dua judul. Judul yang hanya beda embel-embel edisi
// ("Final Cut", "Complete Edition") tetap dianggap cocok bila sisa katanya >= 2.
const titleScore = (a, b) => {
  const left = tokensOf(a);
  const right = tokensOf(b);
  if (seriesNumbers(left) !== seriesNumbers(right)) return 0;

  const shared = [...left].filter((word) => right.has(word)).length;
  const jaccard = shared / (left.size + right.size - shared || 1);
  const smaller = Math.min(left.size, right.size);
  const containment = smaller >= 2 ? (shared / smaller) * 0.85 : 0;
  return Math.max(jaccard, containment);
};

// Pilih hasil RAWG terbaik; tahun rilis yang sama menjadi pembeda antara game asli dan remake-nya.
const pickBest = (game, results) => {
  let best = null;
  for (const result of results) {
    if (!result.background_image) continue;
    let score = titleScore(game.name, result.name);

    const year = Number(result.released?.slice(0, 4));
    if (year && game.release_year) {
      const gap = Math.abs(year - game.release_year);
      score += gap === 0 ? 0.15 : gap === 1 ? 0.05 : -0.1;
    }
    if (!best || score > best.score) best = { result, score };
  }
  return best && best.score >= 0.7 ? best : null;
};

// ---------- Panggil RAWG ----------
const searchRawg = async (name) =>
  (await rawgGet("/games", { search: name, search_precise: "true", page_size: "6" })).results ?? [];

// ---------- Jalankan ----------
const { rows: games } = await query(
  `SELECT id, name, release_year FROM games
    WHERE cover_url IS NULL ${force ? "OR cover_url LIKE 'https://media.rawg.io/%'" : ""}
    ORDER BY ratings_count DESC ${limit > 0 ? `LIMIT ${limit}` : ""}`
);
console.log(`${games.length} game diproses${dryRun ? " (dry-run, tidak menyimpan)" : ""}`);

const unmatched = [];
let saved = 0;

try {
  for (const game of games) {
    const match = pickBest(game, await searchRawg(game.name));

    if (!match) {
      unmatched.push(game.name);
      console.log(`✘ ${game.name}`);
    } else {
      if (!dryRun) await query("UPDATE games SET cover_url = ? WHERE id = ?", [match.result.background_image, game.id]);
      saved++;
      console.log(`✔ ${game.name}  ←  ${match.result.name} (${match.result.released?.slice(0, 4) ?? "?"}) skor ${match.score.toFixed(2)}`);
    }
    await sleep(DELAY_MS);
  }
} catch (error) {
  console.error(`\nBerhenti: ${error.message}. Yang sudah tersimpan tetap aman; jalankan lagi untuk melanjutkan.`);
}

console.log(`\nSelesai: ${saved} cover ${dryRun ? "cocok" : "tersimpan"}, ${unmatched.length} tidak ditemukan.`);
if (unmatched.length > 0) console.log("Belum ada cover (bisa diunggah manual lewat Panel Admin):\n - " + unmatched.slice(0, 40).join("\n - "));
await pool.end();
