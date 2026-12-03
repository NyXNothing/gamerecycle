import { query, withTransaction } from "../Config/database.js";
import { badRequest, conflict, notFound } from "../Utils/ApiError.js";
import { parseId } from "../Utils/params.js";
import { attachImages, listingSelect } from "../Services/queries.js";
import { MAX_PHOTOS_PER_LISTING } from "../Utils/constants.js";
import { deleteUploadedFiles, publicUrlOf } from "../Middlewares/upload.js";

// Pastikan platform & game yang dipilih penjual masuk akal.
// Contoh: game yang hanya ada di PC tidak boleh dijual sebagai kaset PlayStation.
const assertValidItem = async ({ item_type, game_id, platform_id }) => {
  let platform = null;
  if (platform_id) {
    const { rows } = await query("SELECT category FROM platforms WHERE id = ?", [platform_id]);
    if (rows.length === 0) throw badRequest("PLATFORM_NOT_FOUND", "Platform not found");
    platform = rows[0];
  }

  if (item_type === "accessory") return; // platform opsional: tanpa platform = universal

  if (item_type === "console") {
    if (platform.category !== "console") throw badRequest("PLATFORM_MISMATCH", "A console must use a console platform");
    return;
  }

  if (!game_id) throw badRequest("GAME_REQUIRED", "Choose which game this item is");
  const game = await query("SELECT on_pc, on_console, on_mobile FROM games WHERE id = ?", [game_id]);
  if (game.rowCount === 0) throw badRequest("GAME_NOT_FOUND", "Game not found");

  if (!game.rows[0][`on_${platform.category}`]) {
    throw badRequest("PLATFORM_MISMATCH", "This game is not available on that platform type");
  }
};

const findMyListing = async (listingId, storeId) => {
  const { rows } = await query("SELECT * FROM listings WHERE id = ? AND store_id = ? AND status <> 'archived'", [
    listingId,
    storeId,
  ]);
  if (rows.length === 0) throw notFound("LISTING_NOT_FOUND", "Item not found");
  return rows[0];
};

const readListing = async (listingId) => {
  const { rows } = await query(`${listingSelect()} WHERE l.id = ?`, [listingId]);
  return (await attachImages(rows))[0];
};

// keep_images = JSON berisi URL foto lama yang tetap dipakai. Tidak dikirim = semua foto lama dipertahankan.
const readKeptImages = (raw, currentUrls) => {
  if (raw === undefined) return currentUrls;

  let keep;
  try {
    keep = JSON.parse(raw);
  } catch {
    throw badRequest("VALIDATION_ERROR", "keep_images must be a JSON array");
  }
  if (!Array.isArray(keep)) throw badRequest("VALIDATION_ERROR", "keep_images must be a JSON array");

  return currentUrls.filter((url) => keep.includes(url)); // hanya foto milik barang ini yang dihitung
};

const saveImages = async (db, listingId, urls) => {
  for (const [position, url] of urls.entries()) {
    await db.query("INSERT INTO listing_images (listing_id, url, position) VALUES (?, ?, ?)", [listingId, url, position]);
  }
};

// ---------- Barang dagangan ----------
export const listMyListings = async (req, res) => {
  const { rows } = await query(
    `${listingSelect()} WHERE l.store_id = ? AND l.status <> 'archived' ORDER BY l.created_at DESC, l.id DESC`,
    [req.user.storeId]
  );
  res.json({ items: await attachImages(rows) });
};

export const createListing = async (req, res) => {
  const body = req.body;
  const photos = (req.files ?? []).map(publicUrlOf);
  if (photos.length === 0) throw badRequest("PHOTO_REQUIRED", "Upload at least one product photo");

  await assertValidItem(body);

  const listingId = await withTransaction(async (db) => {
    // Barang baru selalu berstatus "pending" sampai Admin memeriksa kelayakannya.
    const { insertId } = await db.query(
      `INSERT INTO listings (store_id, item_type, game_id, platform_id, accessory_type, title, description, price, stock, item_condition)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [req.user.storeId, body.item_type, body.game_id ?? null, body.platform_id ?? null, body.accessory_type ?? null,
       body.title, body.description, body.price, body.stock, body.item_condition]
    );
    await saveImages(db, insertId, photos);
    return insertId;
  });

  res.status(201).json({ listing: await readListing(listingId) });
};

export const updateListing = async (req, res) => {
  const body = req.body;
  const listing = await findMyListing(parseId(req.params.id), req.user.storeId);
  await assertValidItem(body);

  const { rows: imageRows } = await query("SELECT url FROM listing_images WHERE listing_id = ? ORDER BY position, id", [listing.id]);
  const currentPhotos = imageRows.map((row) => row.url);
  const newPhotos = (req.files ?? []).map(publicUrlOf);
  const keptPhotos = readKeptImages(body.keep_images, currentPhotos);

  // Foto lama yang dipertahankan + foto baru: minimal 1, maksimal 4.
  const finalPhotos = [...keptPhotos, ...newPhotos];
  if (finalPhotos.length === 0) throw badRequest("PHOTO_REQUIRED", "Upload at least one product photo");
  if (finalPhotos.length > MAX_PHOTOS_PER_LISTING) throw badRequest("TOO_MANY_PHOTOS", `Maximum ${MAX_PHOTOS_PER_LISTING} photos`);

  // Mengubah harga/stok tidak perlu dicek ulang. Mengubah identitas barang atau foto: perlu.
  const photosChanged = newPhotos.length > 0 || keptPhotos.length !== currentPhotos.length;
  const needsReview =
    photosChanged ||
    listing.item_type !== body.item_type ||
    listing.game_id !== (body.game_id ?? null) ||
    listing.platform_id !== (body.platform_id ?? null) ||
    listing.accessory_type !== (body.accessory_type ?? null) ||
    listing.title !== body.title ||
    listing.description !== body.description ||
    listing.item_condition !== body.item_condition;
  const status = needsReview ? "pending" : listing.status;

  await withTransaction(async (db) => {
    await db.query(
      `UPDATE listings
          SET item_type = ?, game_id = ?, platform_id = ?, accessory_type = ?, title = ?, description = ?,
              price = ?, stock = ?, item_condition = ?, status = ?, updated_at = NOW(),
              review_note = CASE WHEN ? = 'pending' THEN NULL ELSE review_note END
        WHERE id = ?`,
      [body.item_type, body.game_id ?? null, body.platform_id ?? null, body.accessory_type ?? null, body.title,
       body.description, body.price, body.stock, body.item_condition, status, status, listing.id]
    );

    if (photosChanged) {
      await db.query("DELETE FROM listing_images WHERE listing_id = ?", [listing.id]);
      await saveImages(db, listing.id, finalPhotos);
    }
  });

  // File foto yang dibuang pengguna dihapus dari server.
  await deleteUploadedFiles(currentPhotos.filter((url) => !keptPhotos.includes(url)));

  res.json({ listing: await readListing(listing.id) });
};

// "Hapus" = arsipkan, supaya riwayat pesanan lama tetap utuh.
export const archiveListing = async (req, res) => {
  const listing = await findMyListing(parseId(req.params.id), req.user.storeId);
  await query("UPDATE listings SET status = 'archived', updated_at = NOW() WHERE id = ?", [listing.id]);
  await query("DELETE FROM cart_items WHERE listing_id = ?", [listing.id]);
  res.status(204).end();
};

// ---------- Pesanan masuk ----------
export const listIncomingOrders = async (req, res) => {
  const { rows } = await query(
    `SELECT oi.id, oi.order_id, oi.title, oi.unit_price, oi.quantity, oi.admin_fee,
            oi.seller_earning, oi.status, oi.created_at,
            o.shipping_name, o.shipping_phone, o.shipping_address, u.name AS buyer_name
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       JOIN users u  ON u.id = o.buyer_id
      WHERE oi.store_id = ?
      ORDER BY oi.created_at DESC, oi.id DESC`,
    [req.user.storeId]
  );
  res.json({ items: rows });
};

export const markShipped = async (req, res) => {
  const result = await query("UPDATE order_items SET status = 'shipped' WHERE id = ? AND store_id = ? AND status = 'paid'", [
    parseId(req.params.itemId),
    req.user.storeId,
  ]);
  if (result.rowCount === 0) throw conflict("INVALID_STATUS_CHANGE", "This order cannot be shipped");
  res.json({ ok: true });
};

// Ringkasan toko: jumlah barang, penjualan, biaya admin yang dipotong, dan pendapatan bersih.
export const getSummary = async (req, res) => {
  const [listings, sales] = await Promise.all([
    query(
      `SELECT status, COUNT(*) AS count FROM listings
        WHERE store_id = ? AND status <> 'archived' GROUP BY status`,
      [req.user.storeId]
    ),
    query(
      `SELECT COALESCE(SUM(quantity), 0) AS items_sold,
              COALESCE(SUM(unit_price * quantity), 0) AS gross_sales,
              COALESCE(SUM(admin_fee), 0) AS admin_fees,
              COALESCE(SUM(seller_earning), 0) AS net_earnings
         FROM order_items WHERE store_id = ?`,
      [req.user.storeId]
    ),
  ]);

  res.json({
    listings_by_status: Object.fromEntries(listings.rows.map((row) => [row.status, row.count])),
    ...sales.rows[0],
  });
};
