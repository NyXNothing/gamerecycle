import { query } from "../Config/database.js";
import { conflict, notFound } from "../Utils/ApiError.js";
import { parseId } from "../Utils/params.js";
import { attachImages, listingSelect } from "../Services/queries.js";

const findStoreByOwner = async (ownerId) => {
  const { rows } = await query("SELECT * FROM stores WHERE owner_id = ?", [ownerId]);
  return rows[0] ?? null;
};

// User biasa membuka toko -> otomatis bisa berjualan.
export const openStore = async (req, res) => {
  if (req.user.storeId) throw conflict("STORE_EXISTS", "You already have a store");

  const { name, description, city } = req.body;
  await query("INSERT INTO stores (owner_id, name, description, city) VALUES (?, ?, ?, ?)", [
    req.user.id,
    name,
    description,
    city ?? null,
  ]);
  res.status(201).json({ store: await findStoreByOwner(req.user.id) });
};

export const getMyStore = async (req, res) => {
  res.json({ store: await findStoreByOwner(req.user.id) });
};

export const updateMyStore = async (req, res) => {
  if (!(await findStoreByOwner(req.user.id))) throw notFound("STORE_NOT_FOUND", "Store not found");

  const { name, description, city } = req.body;
  await query("UPDATE stores SET name = ?, description = ?, city = ? WHERE owner_id = ?", [
    name,
    description,
    city ?? null,
    req.user.id,
  ]);
  res.json({ store: await findStoreByOwner(req.user.id) });
};

// Halaman toko yang bisa dilihat siapa saja.
export const getStoreProfile = async (req, res) => {
  const storeId = parseId(req.params.id);
  const { rows } = await query(
    `SELECT s.id, s.name, s.description, s.city, s.created_at
       FROM stores s JOIN users u ON u.id = s.owner_id
      WHERE s.id = ? AND u.is_active = 1`,
    [storeId]
  );
  if (rows.length === 0) throw notFound("STORE_NOT_FOUND", "Store not found");

  const listings = await query(`${listingSelect("available_listings")} WHERE l.store_id = ? ORDER BY l.created_at DESC`, [storeId]);
  res.json({ store: rows[0], listings: await attachImages(listings.rows) });
};
