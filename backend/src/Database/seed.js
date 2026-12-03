// Mengisi database saat pertama kali dijalankan:
//  1. Jenis platform/console
//  2. Katalog game: dari RAWG API jika RAWG_API_KEY diisi (jumlah: RAWG_IMPORT_COUNT), kalau tidak atau gagal
//     memakai Data/game_dataset.csv sebagai cadangan
//  3. Akun & barang demo (hanya jika SEED_DEMO=true)
// Aman dijalankan berulang: jika katalog game sudah terisi, seed dilewati.
// Akun Admin dibuat dari ADMIN_EMAIL & ADMIN_PASSWORD (jika diisi) dan tidak pernah ditimpa.

import fs from "node:fs";
import bcrypt from "bcryptjs";
import { parse } from "csv-parse/sync";
import { env } from "../Config/env.js";
import { pool, query, withTransaction } from "../Config/database.js";
import { estimateReferencePrice } from "../Services/pricing.js";
import { importFromRawg } from "./importRawg.js";

const PLATFORMS = [
  { name: "PC (Windows/Mac/Linux)", category: "pc", manufacturer: null, release_year: null },
  { name: "PlayStation 5", category: "console", manufacturer: "Sony", release_year: 2020 },
  { name: "PlayStation 4", category: "console", manufacturer: "Sony", release_year: 2013 },
  { name: "Xbox Series X|S", category: "console", manufacturer: "Microsoft", release_year: 2020 },
  { name: "Xbox One", category: "console", manufacturer: "Microsoft", release_year: 2013 },
  { name: "Nintendo Switch", category: "console", manufacturer: "Nintendo", release_year: 2017 },
  { name: "Android / iOS", category: "mobile", manufacturer: null, release_year: null },
];

const DEMO_ADMIN_PASSWORD = "Admin123!";
const DEMO_USER_PASSWORD = "Password123!";

// ---------- Tunggu database siap (berguna saat Docker baru menyala) ----------
const waitForDatabase = async () => {
  for (let attempt = 1; attempt <= 20; attempt++) {
    try {
      await query("SELECT 1");
      return;
    } catch {
      console.log(`Menunggu database... (${attempt}/20)`);
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }
  throw new Error("Database tidak bisa dihubungi");
};

// ---------- 1. Platform ----------
const seedPlatforms = async () => {
  for (const platform of PLATFORMS) {
    await query("INSERT IGNORE INTO platforms (name, category, manufacturer, release_year) VALUES (?, ?, ?, ?)", [
      platform.name,
      platform.category,
      platform.manufacturer,
      platform.release_year,
    ]);
  }
};

// ---------- 2a. Game dari CSV (cadangan) ----------
const readCsv = () => {
  const file = new URL("../Data/game_dataset.csv", import.meta.url);
  const text = fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "");
  return parse(text, { columns: true, skip_empty_lines: true });
};

const emptyToNull = (value) => (value === "" || value === "None" ? null : value);

const seedGamesFromCsv = async () => {
  const rows = readCsv();
  const seen = new Set();

  await withTransaction(async (db) => {
    for (const row of rows) {
      const name = row.name.trim();
      if (seen.has(name.toLowerCase())) continue; // nama kembar dilewati
      seen.add(name.toLowerCase());

      const game = {
        name,
        rating: Number(row.rating),
        release_year: Number(row.release_year),
        metacritic: emptyToNull(row.metacritic) ? Math.round(Number(row.metacritic)) : null,
      };

      await db.query(
        `INSERT IGNORE INTO games (name, primary_genre, rating, ratings_count, release_year, metacritic, playtime,
                                   genre_count, game_type, platform_count, on_pc, on_console, on_mobile,
                                   esrb_rating, reference_price)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [
          game.name, emptyToNull(row.primary_genre) ?? "Other", game.rating, Number(row.ratings_count),
          game.release_year, game.metacritic, Number(row.playtime), Number(row.genre_count),
          emptyToNull(row.game_type), Number(row.platform_count), row.pc === "True", row.console === "True",
          row.mobile === "True", emptyToNull(row.esrb_rating), estimateReferencePrice(game),
        ]
      );
    }
  });
  console.log(`✔ ${seen.size} game diimpor dari CSV`);
};

// ---------- 2b. Katalog: RAWG dulu, CSV jika tidak tersedia ----------
const seedGames = async () => {
  if (env.rawgApiKey) {
    try {
      console.log(`Mengambil ${env.rawgImportCount} game dari RAWG...`);
      const stats = await importFromRawg({ count: env.rawgImportCount });
      if (stats.inserted > 0) {
        console.log(`✔ ${stats.inserted} game diimpor dari RAWG`);
        return;
      }
      console.warn("RAWG tidak mengembalikan game, memakai CSV sebagai cadangan.");
    } catch (error) {
      console.warn(`Gagal mengambil dari RAWG (${error.message}), memakai CSV sebagai cadangan.`);
    }
  }
  await seedGamesFromCsv();
};

// ---------- 3. Data demo ----------
// Pengacak yang hasilnya selalu sama, supaya data demo konsisten di setiap mesin.
const createRandom = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const DESCRIPTIONS = {
  new: "Segel masih utuh, belum pernah dibuka. Dikirim dengan bubble wrap tebal.",
  like_new: "Kondisi seperti baru, jarang dimainkan. Disc/cartridge mulus tanpa baret, case lengkap.",
  used: "Bekas pemakaian normal, sudah dicek dan berjalan lancar. Ada sedikit bekas pemakaian di case.",
};

const createUser = async ({ name, email, password, role = "user", store }) => {
  const passwordHash = await bcrypt.hash(password, 10);
  const { insertId: userId } = await query("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)", [
    name,
    email,
    passwordHash,
    role,
  ]);
  if (!store) return { id: userId };

  const shop = await query("INSERT INTO stores (owner_id, name, description, city) VALUES (?, ?, ?, ?)", [
    userId,
    store.name,
    store.description,
    store.city,
  ]);
  return { id: userId, storeId: shop.insertId };
};

const insertListing = async (listing) => {
  const { insertId } = await query(
    `INSERT INTO listings (store_id, item_type, game_id, platform_id, accessory_type, title, description, price,
                           stock, item_condition, status, review_note, reviewed_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?, CASE WHEN ? = 'pending' THEN NULL ELSE NOW() END)`,
    [listing.storeId, listing.itemType, listing.gameId ?? null, listing.platformId ?? null, listing.accessoryType ?? null,
     listing.title, listing.description, listing.price, listing.stock, listing.condition,
     listing.status ?? "approved", listing.reviewNote ?? null, listing.status ?? "approved"]
  );
  return insertId;
};

const seedDemo = async () => {
  await createUser({ name: "Admin GameRecycle", email: "admin@gamerecycle.test", password: DEMO_ADMIN_PASSWORD, role: "admin" });
  const budi = await createUser({
    name: "Budi Santoso", email: "budi@gamerecycle.test", password: DEMO_USER_PASSWORD,
    store: { name: "Kaset Budi", description: "Kaset dan konsol bekas terawat dari Semarang.", city: "Semarang" },
  });
  const sari = await createUser({
    name: "Sari Wulandari", email: "sari@gamerecycle.test", password: DEMO_USER_PASSWORD,
    store: { name: "Sari Retro Corner", description: "Koleksi game original, packing aman.", city: "Bandung" },
  });
  await createUser({ name: "Dimas Pembeli", email: "dimas@gamerecycle.test", password: DEMO_USER_PASSWORD });

  const random = createRandom(2026);
  const sellers = [budi, sari];

  const { rows: platforms } = await query("SELECT id, name, category FROM platforms ORDER BY id");
  const byCategory = (category) => platforms.filter((platform) => platform.category === category);
  const pick = (list) => list[Math.floor(random() * list.length)];
  const platformId = (name) => platforms.find((platform) => platform.name === name).id;

  // Kaset game: 36 game terpopuler, sebagian dijual oleh dua toko sekaligus.
  const { rows: games } = await query("SELECT * FROM games ORDER BY ratings_count DESC, id LIMIT 36");
  const conditions = ["new", "like_new", "used"];
  let created = 0;

  for (const [index, game] of games.entries()) {
    const category = game.on_console ? "console" : game.on_pc ? "pc" : "mobile";
    const offerCount = index < 12 ? 2 : 1;

    for (let offer = 0; offer < offerCount; offer++) {
      const platform = pick(byCategory(category));
      const condition = conditions[(index + offer) % 3];
      const isPending = created % 11 === 5;
      const isRejected = created === 7;

      await insertListing({
        storeId: sellers[(index + offer) % 2].storeId,
        itemType: "game",
        gameId: game.id,
        platformId: platform.id,
        title: `${game.name} (${platform.name})`.slice(0, 150),
        description: DESCRIPTIONS[condition],
        price: Math.round((game.reference_price * (0.65 + random() * 0.4)) / 1000) * 1000,
        stock: 1 + Math.floor(random() * 4),
        condition,
        status: isRejected ? "rejected" : isPending ? "pending" : "approved",
        reviewNote: isRejected ? "Foto kurang jelas, mohon unggah ulang dengan pencahayaan lebih baik." : null,
      });
      created++;
    }
  }

  // Konsol.
  const consoles = [
    ["PlayStation 5", "PlayStation 5 Slim Disc Edition fullset", "like_new", 7_200_000, "Garansi resmi masih aktif, 2 stik, kabel lengkap."],
    ["PlayStation 4", "PS4 Slim 500GB + 2 stik", "used", 2_400_000, "Mesin sehat, sudah servis thermal paste, siap main."],
    ["Nintendo Switch", "Nintendo Switch OLED bonus case", "like_new", 4_300_000, "Layar OLED tanpa dead pixel, joy-con normal."],
    ["Xbox Series X|S", "Xbox Series S 512GB", "new", 4_100_000, "Baru, segel resmi distributor."],
  ];
  for (const [index, [platformName, title, condition, price, description]] of consoles.entries()) {
    await insertListing({
      storeId: sellers[index % 2].storeId,
      itemType: "console",
      platformId: platformId(platformName),
      title, description, price, stock: 1, condition,
    });
  }

  // Aksesoris. Tanpa platform = universal (cocok untuk semua).
  const accessories = [
    ["controller", "PlayStation 5", "Stik DualSense PS5 putih", "like_new", 850_000, "Analog halus, tidak drift, baterai awet. Kabel USB-C ikut."],
    ["controller", "Xbox Series X|S", "Stik Xbox Wireless Carbon Black", "used", 650_000, "Berfungsi normal di Xbox dan PC. Tanpa baterai."],
    ["controller", "Nintendo Switch", "Joy-Con pair neon merah-biru", "used", 900_000, "Tidak ada drift, strap lengkap."],
    ["headset", null, "Headset gaming 7.1 kabel USB + jack 3.5mm", "like_new", 450_000, "Mic jernih, cocok untuk PC dan konsol. Bantalan telinga masih empuk."],
    ["charger", "PlayStation 5", "Charging station DualSense", "new", 400_000, "Mengisi dua stik sekaligus. Baru, segel."],
    ["memory_card", "Nintendo Switch", "MicroSD 256GB untuk Switch", "new", 320_000, "Kecepatan baca tinggi, garansi toko."],
    ["cable", null, "Kabel HDMI 2.1 8K 2 meter", "new", 150_000, "Mendukung 4K 120Hz untuk PS5 dan Xbox Series."],
    ["case", "Nintendo Switch", "Hard case Switch dengan slot 10 kartu", "new", 120_000, "Pelindung tebal anti benturan."],
  ];
  for (const [index, [accessoryType, platformName, title, condition, price, description]] of accessories.entries()) {
    await insertListing({
      storeId: sellers[index % 2].storeId,
      itemType: "accessory",
      accessoryType,
      platformId: platformName ? platformId(platformName) : null,
      title, description, price, stock: 1 + (index % 3), condition,
    });
  }

  console.log("✔ Data demo dibuat");
  console.log("   Admin   : admin@gamerecycle.test / " + DEMO_ADMIN_PASSWORD);
  console.log("   Penjual : budi@gamerecycle.test, sari@gamerecycle.test / " + DEMO_USER_PASSWORD);
  console.log("   Pembeli : dimas@gamerecycle.test / " + DEMO_USER_PASSWORD);
};

// ---------- Akun Admin pertama (dari .env) ----------
const ensureAdmin = async () => {
  if (!env.adminEmail || !env.adminPassword) return;
  if (env.adminPassword.length < 8) throw new Error("ADMIN_PASSWORD minimal 8 karakter");

  const existing = await query("SELECT 1 FROM users WHERE email = ?", [env.adminEmail]);
  if (existing.rowCount > 0) return;

  await createUser({ name: "Admin", email: env.adminEmail, password: env.adminPassword, role: "admin" });
  console.log(`✔ Akun admin dibuat: ${env.adminEmail}`);
};

// ---------- Jalankan ----------
await waitForDatabase();

const { rows } = await query("SELECT COUNT(*) AS total FROM games");
if (rows[0].total > 0) {
  console.log("Database sudah berisi data, seed dilewati.");
} else {
  await seedPlatforms();
  await seedGames();
  if (env.seedDemo) await seedDemo();
}

await ensureAdmin();
await pool.end();
