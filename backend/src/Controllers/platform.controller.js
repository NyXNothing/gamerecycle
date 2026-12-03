import { query } from "../Config/database.js";
import { notFound } from "../Utils/ApiError.js";
import { parseId } from "../Utils/params.js";
import { deleteUploadedFiles, publicUrlOf } from "../Middlewares/upload.js";

const findPlatform = async (platformId) => {
  const { rows } = await query("SELECT * FROM platforms WHERE id = ?", [platformId]);
  if (rows.length === 0) throw notFound("PLATFORM_NOT_FOUND", "Platform not found");
  return rows[0];
};

// ---------- Publik ----------
export const listPlatforms = async (req, res) => {
  const { rows } = await query("SELECT * FROM platforms ORDER BY category, name");
  res.json({ items: rows });
};

// ---------- Admin: tambah / ubah jenis console beserta fotonya ----------
export const createPlatform = async (req, res) => {
  const { name, category, manufacturer, release_year } = req.body;
  const imageUrl = req.file ? publicUrlOf(req.file) : null;

  const { insertId } = await query(
    `INSERT INTO platforms (name, category, manufacturer, release_year, image_url) VALUES (?, ?, ?, ?, ?)`,
    [name, category, manufacturer ?? null, release_year ?? null, imageUrl]
  );
  res.status(201).json({ platform: await findPlatform(insertId) });
};

export const updatePlatform = async (req, res) => {
  const { name, category, manufacturer, release_year, remove_image } = req.body;
  const current = await findPlatform(parseId(req.params.id));
  const oldImage = current.image_url;

  // Foto baru menggantikan yang lama. Tanpa foto baru: foto lama dipertahankan, kecuali dihapus lewat centang.
  const newImage = req.file ? publicUrlOf(req.file) : null;
  const imageUrl = newImage ?? (remove_image ? null : oldImage);

  await query(
    `UPDATE platforms SET name = ?, category = ?, manufacturer = ?, release_year = ?, image_url = ? WHERE id = ?`,
    [name, category, manufacturer ?? null, release_year ?? null, imageUrl, current.id]
  );

  if (oldImage && oldImage !== imageUrl) await deleteUploadedFiles([oldImage]);
  res.json({ platform: await findPlatform(current.id) });
};

// Platform yang masih dipakai listing tidak bisa dihapus (ditangani errorHandler -> 409 IN_USE).
export const deletePlatform = async (req, res) => {
  const platform = await findPlatform(parseId(req.params.id));
  await query("DELETE FROM platforms WHERE id = ?", [platform.id]);
  if (platform.image_url) await deleteUploadedFiles([platform.image_url]);
  res.status(204).end();
};
