// Smoke test: menguji alur utama terhadap API yang sedang berjalan.
// Jalankan API dulu (docker compose up) dengan SEED_DEMO=true pada database kosong, lalu:  npm test
// Tes terakhir sengaja menghabiskan batas login, jadi untuk mengulang tes restart dulu API-nya (limiter ada di memori).
import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import mysql from "mysql2/promise";

const BASE = process.env.API_URL ?? "http://localhost:4000";
const stamp = Date.now();

const call = async (method, path, { token, json, form } = {}) => {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (json) headers["Content-Type"] = "application/json";

  const response = await fetch(BASE + path, {
    method,
    headers,
    body: json ? JSON.stringify(json) : form,
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null, headers: response.headers };
};

const login = async (email, password) => (await call("POST", "/api/auth/login", { json: { email, password } })).body.token;

// PNG 1x1 valid, dipakai sebagai foto produk uji.
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
);
const listingForm = (fields, withPhoto = true) => {
  const form = new FormData();
  Object.entries(fields).forEach(([key, value]) => form.append(key, String(value)));
  if (withPhoto) form.append("images", new Blob([PNG], { type: "image/png" }), "foto.png");
  return form;
};

// Koneksi langsung ke database, dipakai tes untuk menyisipkan token reset yang tokennya kita ketahui.
const db = () =>
  mysql.createConnection({
    host: process.env.DB_HOST ?? "localhost",
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? "gamerecycle",
    password: process.env.DB_PASSWORD ?? "gamerecycle",
    database: process.env.DB_NAME ?? "gamerecycle",
    timezone: "Z",
  });

// File "PNG" berukuran tertentu: header PNG asli + isi nol (cukup untuk lolos pengecekan tipe file).
const fakePng = (megabytes) => Buffer.concat([PNG, Buffer.alloc(Math.floor(megabytes * 1024 * 1024))]);

const formWithPhotos = (fields, photos = [PNG]) => {
  const form = new FormData();
  Object.entries(fields).forEach(([key, value]) => form.append(key, String(value)));
  photos.forEach((photo, index) => form.append("images", new Blob([photo], { type: "image/png" }), `foto${index}.png`));
  return form;
};

const state = {};

// Penjual baru (daftar + buka toko), supaya kuota upload per-menit tiap tes tidak saling mengganggu.
const newSeller = async (label) => {
  const reg = await call("POST", "/api/auth/register", { json: { name: label, email: `${label}${stamp}@mail.test`, password: "rahasia123" } });
  await call("POST", "/api/my-store", { token: reg.body.token, json: { name: `Toko ${label}`, description: "Toko untuk pengujian", city: "Uji" } });
  return reg.body.token;
};

test("health check & limit status", async () => {
  const health = await call("GET", "/api/health");
  assert.equal(health.status, 200);
  assert.equal(health.body.database, "up");

  const limit = await call("GET", "/api/limit-status");
  assert.equal(limit.status, 200);
  assert.ok(limit.body.remaining < limit.body.limit);
  assert.ok(limit.headers.get("ratelimit"), "header RateLimit harus ada");
});

test("katalog: pencarian, filter, dan detail game", async () => {
  const all = await call("GET", "/api/games?limit=5");
  assert.equal(all.body.items.length, 5);
  assert.equal(all.body.pagination.total, 1000);

  const filtered = await call("GET", "/api/games?genre=RPG&platform=console&min_rating=4&sort=rating");
  assert.ok(filtered.body.items.length > 0);
  assert.ok(filtered.body.items.every((g) => g.primary_genre === "RPG" && g.on_console && g.rating >= 4));

  const search = await call("GET", "/api/games?search=witcher");
  assert.ok(search.body.items.some((g) => /witcher/i.test(g.name)));

  const sqlInjection = await call("GET", "/api/games?search=%27%3B%20DROP%20TABLE%20games%3B--");
  assert.equal(sqlInjection.status, 200);

  state.game = all.body.items[0];
  const detail = await call("GET", `/api/games/${state.game.id}`);
  assert.equal(detail.body.game.id, state.game.id);
  assert.ok(Array.isArray(detail.body.offers));
});

test("rekomendasi: tamu, mirip game, dan personal", async () => {
  const guest = await call("GET", "/api/recommendations/for-you");
  assert.equal(guest.body.items.length, 8);
  assert.equal(guest.body.personalized, false);

  const similar = await call("GET", `/api/games/${state.game.id}/recommendations`);
  assert.equal(similar.body.items.length, 8);
  assert.ok(similar.body.items.every((g) => g.id !== state.game.id));
  assert.ok(similar.body.items[0].reasons.length > 0);

  const token = await login("dimas@gamerecycle.test", "Password123!");
  const rpg = (await call("GET", "/api/games?genre=RPG&limit=3")).body.items;
  for (const g of rpg) await call("POST", `/api/wishlist/${g.id}`, { token });

  const personal = await call("GET", "/api/recommendations/for-you", { token });
  assert.equal(personal.body.personalized, true);
  const rpgShare = personal.body.items.filter((g) => g.primary_genre === "RPG").length;
  assert.ok(rpgShare >= 4, `harusnya dominan RPG, dapat ${rpgShare}`);
  assert.ok(personal.body.items.every((g) => !rpg.some((w) => w.id === g.id)), "game wishlist tidak direkomendasikan lagi");
});

test("auth: register, login salah, token palsu, role", async () => {
  const email = `uji${stamp}@mail.test`;
  const register = await call("POST", "/api/auth/register", { json: { name: "Penguji", email, password: "rahasia123" } });
  assert.equal(register.status, 201);
  state.userToken = register.body.token;

  const duplicate = await call("POST", "/api/auth/register", { json: { name: "Penguji", email, password: "rahasia123" } });
  assert.equal(duplicate.status, 409);

  const invalid = await call("POST", "/api/auth/register", { json: { name: "A", email: "bukan-email", password: "1" } });
  assert.equal(invalid.status, 400);
  assert.equal(invalid.body.error.code, "VALIDATION_ERROR");

  const wrong = await call("POST", "/api/auth/login", { json: { email, password: "salah-salah" } });
  assert.equal(wrong.status, 401);

  assert.equal((await call("GET", "/api/cart")).status, 401);
  assert.equal((await call("GET", "/api/cart", { token: "palsu" })).status, 401);
  assert.equal((await call("GET", "/api/admin/stats", { token: state.userToken })).status, 403);
  assert.equal((await call("GET", "/api/rute-tidak-ada")).status, 404);
});

test("penjual: buka toko, jual barang dengan foto, admin menyetujui", async () => {
  const token = state.userToken;

  const blocked = await call("GET", "/api/seller/listings", { token });
  assert.equal(blocked.status, 403);
  assert.equal(blocked.body.error.code, "STORE_REQUIRED");

  const store = await call("POST", "/api/my-store", { token, json: { name: "Toko Uji", description: "Toko untuk pengujian", city: "Semarang" } });
  assert.equal(store.status, 201);
  state.storeId = store.body.store.id;

  // game yang hanya ada di PC tidak boleh dijual di platform console
  const pcOnly = (await call("GET", "/api/games?platform=pc&limit=48&sort=name")).body.items.find((g) => !g.on_console);
  const platforms = (await call("GET", "/api/platforms")).body.items;
  const ps5 = platforms.find((p) => p.name === "PlayStation 5");
  const mismatch = await call("POST", "/api/seller/listings", {
    token,
    form: listingForm({ item_type: "game", game_id: pcOnly.id, platform_id: ps5.id, title: "Kaset salah", description: "Deskripsi cukup panjang", price: 100000, stock: 1, item_condition: "used" }),
  });
  assert.equal(mismatch.body.error.code, "PLATFORM_MISMATCH");

  const noPhoto = await call("POST", "/api/seller/listings", {
    token,
    form: listingForm({ item_type: "console", platform_id: ps5.id, title: "PS5 uji", description: "Deskripsi cukup panjang", price: 5000000, stock: 1, item_condition: "used" }, false),
  });
  assert.equal(noPhoto.body.error.code, "PHOTO_REQUIRED");

  const fakeImage = new FormData();
  fakeImage.append("images", new Blob(["ini bukan gambar"], { type: "image/png" }), "palsu.png");
  const fake = await call("POST", "/api/seller/listings", { token, form: fakeImage });
  assert.equal(fake.body.error.code, "IMAGE_TYPE_INVALID");

  const created = await call("POST", "/api/seller/listings", {
    token,
    form: listingForm({ item_type: "console", platform_id: ps5.id, title: "PS5 Uji Coba", description: "Konsol uji coba dengan deskripsi lengkap", price: 5000000, stock: 2, item_condition: "like_new" }),
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.listing.status, "pending");
  assert.equal(created.body.listing.images.length, 1);
  state.listing = created.body.listing;

  const photo = await fetch(BASE + state.listing.images[0]);
  assert.equal(photo.status, 200);

  // belum disetujui -> belum tampil di marketplace
  assert.equal((await call("GET", `/api/listings/${state.listing.id}`)).status, 404);

  state.adminToken = await login("admin@gamerecycle.test", "Admin123!");
  const pending = await call("GET", "/api/admin/listings?status=pending", { token: state.adminToken });
  assert.ok(pending.body.items.some((l) => l.id === state.listing.id));

  const rejectNoNote = await call("PATCH", `/api/admin/listings/${state.listing.id}/review`, { token: state.adminToken, json: { decision: "reject" } });
  assert.equal(rejectNoNote.status, 400);

  const approved = await call("PATCH", `/api/admin/listings/${state.listing.id}/review`, { token: state.adminToken, json: { decision: "approve" } });
  assert.equal(approved.body.listing.status, "approved");
  assert.equal((await call("GET", `/api/listings/${state.listing.id}`)).status, 200);
});

test("pembeli: keranjang, checkout, biaya admin, alur pengiriman", async () => {
  const buyer = await login("dimas@gamerecycle.test", "Password123!");

  const own = await call("POST", "/api/cart", { token: state.userToken, json: { listing_id: state.listing.id } });
  assert.equal(own.body.error.code, "OWN_LISTING");

  const add = await call("POST", "/api/cart", { token: buyer, json: { listing_id: state.listing.id, quantity: 5 } });
  assert.equal(add.status, 201);
  assert.equal(add.body.items[0].quantity, 2, "jumlah dibatasi oleh stok");
  assert.equal(add.body.subtotal, 10_000_000);

  const bad = await call("POST", "/api/orders/checkout", { token: buyer, json: { shipping_name: "D", shipping_phone: "x", shipping_address: "y", payment_method: "bitcoin" } });
  assert.equal(bad.status, 400);

  const order = await call("POST", "/api/orders/checkout", {
    token: buyer,
    json: { shipping_name: "Dimas", shipping_phone: "081234567890", shipping_address: "Jl. Pemuda No. 1, Semarang", payment_method: "ewallet" },
  });
  assert.equal(order.status, 201);
  assert.equal(order.body.order.total, 10_000_000);

  assert.equal((await call("GET", "/api/cart", { token: buyer })).body.items.length, 0, "keranjang dikosongkan");
  assert.equal((await call("GET", `/api/listings/${state.listing.id}`)).status, 404, "stok habis -> tidak tampil");

  const summary = await call("GET", "/api/seller/summary", { token: state.userToken });
  assert.equal(summary.body.gross_sales, 10_000_000);
  assert.equal(summary.body.admin_fees, 500_000, "biaya admin 5%");
  assert.equal(summary.body.net_earnings, 9_500_000);

  const incoming = (await call("GET", "/api/seller/orders", { token: state.userToken })).body.items[0];
  assert.equal(incoming.status, "paid");
  assert.equal((await call("PATCH", `/api/orders/items/${incoming.id}/received`, { token: buyer })).status, 409, "belum dikirim");
  assert.equal((await call("PATCH", `/api/seller/orders/items/${incoming.id}/ship`, { token: state.userToken })).status, 200);
  assert.equal((await call("PATCH", `/api/orders/items/${incoming.id}/received`, { token: buyer })).status, 200);

  const history = await call("GET", "/api/orders", { token: buyer });
  assert.equal(history.body.items[0].items[0].status, "completed");

  const stats = await call("GET", "/api/admin/stats", { token: state.adminToken });
  assert.ok(stats.body.admin_revenue >= 500_000);
});

test("admin: tambah console & game terbaru, kelola user", async () => {
  const platform = await call("POST", "/api/admin/platforms", {
    token: state.adminToken,
    json: { name: `Konsol Baru ${stamp}`, category: "console", manufacturer: "Uji", release_year: 2026 },
  });
  assert.equal(platform.status, 201);
  assert.equal((await call("DELETE", `/api/admin/platforms/${platform.body.platform.id}`, { token: state.adminToken })).status, 204);

  const form = new FormData();
  Object.entries({ name: `Game Baru ${stamp}`, primary_genre: "Action", rating: 4.2, release_year: 2026, reference_price: 450000, on_console: true, on_pc: false, on_mobile: false })
    .forEach(([key, value]) => form.append(key, String(value)));
  form.append("cover", new Blob([PNG], { type: "image/png" }), "cover.png");
  const game = await call("POST", "/api/admin/games", { token: state.adminToken, form });
  assert.equal(game.status, 201);
  assert.ok(game.body.game.cover_url.startsWith("/uploads/"));
  assert.equal((await call("DELETE", `/api/admin/games/${game.body.game.id}`, { token: state.adminToken })).status, 204);

  const users = await call("GET", "/api/admin/users?search=penguji", { token: state.adminToken });
  const target = users.body.items.find((u) => u.email.startsWith(`uji${stamp}`));
  assert.ok(target);

  await call("PATCH", `/api/admin/users/${target.id}/status`, { token: state.adminToken, json: { is_active: false } });
  assert.equal((await call("GET", "/api/auth/me", { token: state.userToken })).body.error.code, "ACCOUNT_SUSPENDED");
  assert.equal((await call("GET", `/api/stores/${state.storeId}`)).status, 404, "toko user suspend disembunyikan");
});

test("admin: foto jenis console (tambah, ganti, hapus)", async () => {
  const platformForm = (extra = {}, withPhoto = false) => {
    const form = new FormData();
    Object.entries({ name: `Konsol Foto ${stamp}`, category: "console", manufacturer: "Uji", release_year: 2026, ...extra })
      .forEach(([key, value]) => form.append(key, String(value)));
    if (withPhoto) form.append("image", new Blob([PNG], { type: "image/png" }), "konsol.png");
    return form;
  };

  const created = await call("POST", "/api/admin/platforms", { token: state.adminToken, form: platformForm({}, true) });
  assert.equal(created.status, 201);
  const first = created.body.platform;
  assert.ok(first.image_url.startsWith("/uploads/"));
  assert.equal((await fetch(BASE + first.image_url)).status, 200);

  // ubah teks tanpa foto baru -> foto lama dipertahankan
  const kept = await call("PUT", `/api/admin/platforms/${first.id}`, { token: state.adminToken, form: platformForm({ manufacturer: "Baru" }) });
  assert.equal(kept.body.platform.image_url, first.image_url);

  // foto baru menggantikan, file lama dihapus dari disk
  const replaced = await call("PUT", `/api/admin/platforms/${first.id}`, { token: state.adminToken, form: platformForm({}, true) });
  assert.notEqual(replaced.body.platform.image_url, first.image_url);
  assert.equal((await fetch(BASE + first.image_url)).status, 404, "foto lama terhapus");

  // tampil di daftar publik
  const list = await call("GET", "/api/platforms");
  assert.ok(list.body.items.find((p) => p.id === first.id).image_url);

  // centang hapus gambar
  const removed = await call("PUT", `/api/admin/platforms/${first.id}`, { token: state.adminToken, form: platformForm({ remove_image: true }) });
  assert.equal(removed.body.platform.image_url, null);
  assert.equal((await fetch(BASE + replaced.body.platform.image_url)).status, 404);

  // file palsu ditolak, user biasa tidak boleh
  const fake = platformForm();
  fake.append("image", new Blob(["bukan gambar"], { type: "image/png" }), "x.png");
  assert.equal((await call("POST", "/api/admin/platforms", { token: state.adminToken, form: fake })).body.error.code, "IMAGE_TYPE_INVALID");
  assert.equal((await call("POST", "/api/admin/platforms", { token: await login("dimas@gamerecycle.test", "Password123!"), form: platformForm({}, true) })).status, 403);

  await call("DELETE", `/api/admin/platforms/${first.id}`, { token: state.adminToken });
});

test("aksesoris: jual, filter jenis & platform, universal cocok semua platform", async () => {
  const token = await login("budi@gamerecycle.test", "Password123!"); // penjual demo (akun "Penguji" sudah di-suspend tes sebelumnya)
  const platforms = (await call("GET", "/api/platforms")).body.items;
  const ps5 = platforms.find((p) => p.name === "PlayStation 5");
  const pc = platforms.find((p) => p.category === "pc");
  const base = { item_type: "accessory", title: "Headset Uji Coba", description: "Headset gaming kondisi bagus untuk pengujian", price: 300000, stock: 3, item_condition: "used" };

  // tanpa jenis aksesoris ditolak
  const noType = await call("POST", "/api/seller/listings", { token, form: formWithPhotos(base) });
  assert.equal(noType.status, 400);
  assert.ok(noType.body.error.details.some((d) => d.field === "accessory_type"));

  // aksesoris universal (tanpa platform) dan khusus PS5
  const universal = await call("POST", "/api/seller/listings", { token, form: formWithPhotos({ ...base, accessory_type: "headset" }) });
  assert.equal(universal.status, 201);
  assert.equal(universal.body.listing.platform_id, null);
  assert.equal(universal.body.listing.accessory_type, "headset");
  const forPs5 = await call("POST", "/api/seller/listings", { token, form: formWithPhotos({ ...base, title: "Stik PS5 Uji", accessory_type: "controller", platform_id: ps5.id }) });
  assert.equal(forPs5.status, 201);

  // game_id dari form diabaikan untuk aksesoris
  const withGame = await call("POST", "/api/seller/listings", { token, form: formWithPhotos({ ...base, title: "Charger Uji", accessory_type: "charger", game_id: 1 }) });
  assert.equal(withGame.body.listing.game_id, null);

  // konsol hanya boleh di platform kategori konsol
  const badConsole = await call("POST", "/api/seller/listings", {
    token, form: formWithPhotos({ item_type: "console", platform_id: pc.id, title: "Konsol salah", description: "Deskripsi cukup panjang", price: 100000, stock: 1, item_condition: "used" }),
  });
  assert.equal(badConsole.body.error.code, "PLATFORM_MISMATCH");

  for (const created of [universal, forPs5, withGame]) {
    await call("PATCH", `/api/admin/listings/${created.body.listing.id}/review`, { token: state.adminToken, json: { decision: "approve" } });
  }

  const all = await call("GET", "/api/listings?item_type=accessory&limit=48");
  assert.ok(all.body.items.length >= 3 + 8, "aksesoris demo + yang baru");
  assert.ok(all.body.items.every((item) => item.item_type === "accessory"));

  const headsets = await call("GET", "/api/listings?item_type=accessory&accessory_type=headset&limit=48");
  assert.ok(headsets.body.items.length >= 2);
  assert.ok(headsets.body.items.every((item) => item.accessory_type === "headset"));

  // filter platform PS5: yang khusus PS5 + yang universal, tidak termasuk khusus Switch
  const forPs5List = await call("GET", `/api/listings?item_type=accessory&platform_id=${ps5.id}&limit=48`);
  const ids = forPs5List.body.items.map((item) => item.id);
  assert.ok(ids.includes(forPs5.body.listing.id) && ids.includes(universal.body.listing.id));
  assert.ok(forPs5List.body.items.every((item) => item.platform_id === null || item.platform_id === ps5.id));

  // aksesoris universal bisa dibeli (masuk keranjang pembeli)
  const buyer = await login("dimas@gamerecycle.test", "Password123!");
  const added = await call("POST", "/api/cart", { token: buyer, json: { listing_id: universal.body.listing.id } });
  assert.equal(added.status, 201);
  assert.equal(added.body.items[0].platform_name, null);
  await call("DELETE", `/api/cart/${universal.body.listing.id}`, { token: buyer });
});

test("foto barang: tambah, pertahankan, hapus, batas jumlah", async () => {
  const token = await newSeller("fotouji");
  const form = formWithPhotos(
    { item_type: "accessory", accessory_type: "cable", title: "Kabel Foto Uji", description: "Kabel untuk menguji foto", price: 50000, stock: 1, item_condition: "new" },
    [PNG, PNG]
  );
  const created = (await call("POST", "/api/seller/listings", { token, form })).body.listing;
  assert.equal(created.images.length, 2);
  const [first, second] = created.images;
  const fields = { item_type: "accessory", accessory_type: "cable", title: "Kabel Foto Uji", description: "Kabel untuk menguji foto", price: 50000, stock: 1, item_condition: "new" };

  // tambah 1 foto baru, pertahankan kedua foto lama -> total 3
  const added = await call("PUT", `/api/seller/listings/${created.id}`, { token, form: formWithPhotos({ ...fields, keep_images: JSON.stringify([first, second]) }, [PNG]) });
  assert.equal(added.body.listing.images.length, 3);
  assert.deepEqual(added.body.listing.images.slice(0, 2), [first, second], "foto lama tetap di depan");

  // buang foto pertama tanpa foto baru -> 2 foto, file pertama terhapus dari server
  const trimmed = await call("PUT", `/api/seller/listings/${created.id}`, { token, form: formWithPhotos({ ...fields, keep_images: JSON.stringify([second, added.body.listing.images[2]]) }, []) });
  assert.equal(trimmed.body.listing.images.length, 2);
  assert.equal((await fetch(BASE + first)).status, 404, "foto yang dibuang terhapus");
  assert.equal((await fetch(BASE + second)).status, 200, "foto yang dipertahankan tetap ada");

  // tanpa keep_images dan tanpa foto baru -> semua foto dipertahankan, hanya harga berubah (tidak perlu cek ulang)
  await call("PATCH", `/api/admin/listings/${created.id}/review`, { token: state.adminToken, json: { decision: "approve" } });
  const priceOnly = await call("PUT", `/api/seller/listings/${created.id}`, { token, form: formWithPhotos({ ...fields, price: 55000 }, []) });
  assert.equal(priceOnly.body.listing.images.length, 2);
  assert.equal(priceOnly.body.listing.status, "approved", "ubah harga saja tidak mengulang pemeriksaan");

  // membuang foto = perlu diperiksa ulang
  const removedOne = await call("PUT", `/api/seller/listings/${created.id}`, { token, form: formWithPhotos({ ...fields, keep_images: JSON.stringify([second]) }, []) });
  assert.equal(removedOne.body.listing.status, "pending");

  // minimal 1 foto, maksimal 4
  const none = await call("PUT", `/api/seller/listings/${created.id}`, { token, form: formWithPhotos({ ...fields, keep_images: "[]" }, []) });
  assert.equal(none.body.error.code, "PHOTO_REQUIRED");
  const tooMany = await call("PUT", `/api/seller/listings/${created.id}`, { token, form: formWithPhotos({ ...fields, keep_images: JSON.stringify([second]) }, [PNG, PNG, PNG, PNG]) });
  assert.equal(tooMany.body.error.code, "TOO_MANY_PHOTOS");
  const fiveFiles = await call("POST", "/api/seller/listings", { token, form: formWithPhotos(fields, [PNG, PNG, PNG, PNG, PNG]) });
  assert.equal(fiveFiles.body.error.code, "TOO_MANY_PHOTOS");

  // URL foto milik barang lain tidak bisa "dipertahankan"
  const other = await call("PUT", `/api/seller/listings/${created.id}`, { token, form: formWithPhotos({ ...fields, keep_images: JSON.stringify(["/uploads/bukan-milikku.png", second]) }, []) });
  assert.equal(other.body.listing.images.length, 1);
  assert.deepEqual(other.body.listing.images, [second]);
});

test("batas ukuran foto 4 MB", async () => {
  const token = await newSeller("ukuranuji");
  const fields = { item_type: "accessory", accessory_type: "case", title: "Case ukuran uji", description: "Menguji batas ukuran foto", price: 50000, stock: 1, item_condition: "new" };

  const tooBig = await call("POST", "/api/seller/listings", { token, form: formWithPhotos(fields, [fakePng(4.5)]) });
  assert.equal(tooBig.status, 400);
  assert.equal(tooBig.body.error.code, "IMAGE_TOO_LARGE");

  const fine = await call("POST", "/api/seller/listings", { token, form: formWithPhotos(fields, [fakePng(3.5)]) });
  assert.equal(fine.status, 201, "3,5 MB masih boleh (sebelumnya batasnya 2 MB)");
});

test("lupa kata sandi: permintaan, token sekali pakai, kedaluwarsa, token login lama tidak berlaku", async () => {
  const email = `lupa${stamp}@mail.test`;
  const reg = await call("POST", "/api/auth/register", { json: { name: "Lupa Sandi", email, password: "sandi-lama-123" } });
  const oldToken = reg.body.token;

  // jawaban sama untuk email terdaftar maupun tidak (tidak membocorkan siapa yang punya akun)
  const known = await call("POST", "/api/auth/forgot-password", { json: { email } });
  const unknown = await call("POST", "/api/auth/forgot-password", { json: { email: `tidak-ada${stamp}@mail.test` } });
  assert.equal(known.status, 200);
  assert.deepEqual(known.body, unknown.body);
  assert.equal((await call("POST", "/api/auth/forgot-password", { json: { email: "bukan-email" } })).status, 400);

  const conn = await db();
  try {
    const [[user]] = await conn.query("SELECT id FROM users WHERE email = ?", [email]);
    const [stored] = await conn.query("SELECT token_hash FROM password_resets WHERE user_id = ?", [user.id]);
    assert.equal(stored.length, 1, "permintaan membuat tepat satu token");
    assert.match(stored[0].token_hash, /^[a-f0-9]{64}$/, "yang tersimpan hash, bukan token asli");

    // token yang kita ketahui, berlaku 1 jam
    const token = crypto.randomBytes(32).toString("hex");
    const hash = (value) => crypto.createHash("sha256").update(value).digest("hex");
    await conn.query("INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 1 HOUR))", [user.id, hash(token)]);

    // token ngawur & kata sandi pendek ditolak
    assert.equal((await call("POST", "/api/auth/reset-password", { json: { token: "a".repeat(64), password: "sandi-baru-123" } })).body.error.code, "INVALID_RESET_TOKEN");
    assert.equal((await call("POST", "/api/auth/reset-password", { json: { token, password: "pendek" } })).status, 400);

    await new Promise((resolve) => setTimeout(resolve, 1200)); // token login lama dibuat > 1 detik sebelum reset
    const reset = await call("POST", "/api/auth/reset-password", { json: { token, password: "sandi-baru-123" } });
    assert.equal(reset.status, 200);

    assert.equal((await call("POST", "/api/auth/login", { json: { email, password: "sandi-lama-123" } })).status, 401, "sandi lama tidak berlaku");
    assert.equal((await call("POST", "/api/auth/login", { json: { email, password: "sandi-baru-123" } })).status, 200);
    assert.equal((await call("GET", "/api/auth/me", { token: oldToken })).status, 401, "sesi lama otomatis keluar");

    // token sekali pakai
    assert.equal((await call("POST", "/api/auth/reset-password", { json: { token, password: "sandi-lain-123" } })).body.error.code, "INVALID_RESET_TOKEN");

    // token kedaluwarsa
    const expired = crypto.randomBytes(32).toString("hex");
    await conn.query("INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?, ?, DATE_SUB(NOW(), INTERVAL 1 MINUTE))", [user.id, hash(expired)]);
    assert.equal((await call("POST", "/api/auth/reset-password", { json: { token: expired, password: "sandi-lain-123" } })).body.error.code, "INVALID_RESET_TOKEN");
  } finally {
    await conn.end();
  }
});

test("rate limiter: spam login diblokir dengan 429", async () => {
  let last;
  for (let i = 0; i < 12; i++) {
    last = await call("POST", "/api/auth/login", { json: { email: "korban@mail.test", password: "tebakan-ngawur" } });
  }
  assert.equal(last.status, 429);
  assert.equal(last.body.error.code, "RATE_LIMITED");
  assert.ok(last.body.error.details.retry_after > 0);
});
