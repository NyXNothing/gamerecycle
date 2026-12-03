import { query } from "../Config/database.js";
import { notFound } from "../Utils/ApiError.js";
import { parseId } from "../Utils/params.js";
import { buildPagination, likePattern, readPagination, readText } from "../Utils/pagination.js";
import { attachImages, listingSelect } from "../Services/queries.js";
import { ACCESSORY_TYPES } from "../Utils/constants.js";

const SORT_OPTIONS = {
  newest: "l.created_at DESC",
  price_asc: "l.price ASC",
  price_desc: "l.price DESC",
};

// Marketplace: semua barang yang boleh dibeli (kaset game, konsol, aksesoris).
export const listListings = async (req, res) => {
  const search = readText(req.query.search);
  const { item_type, accessory_type, platform_id, item_condition, min_price, max_price, store_id, sort } = req.query;
  const pagination = readPagination(req.query);

  const conditions = [];
  const params = [];

  if (search) {
    conditions.push("(l.title LIKE ? OR g.name LIKE ?)");
    params.push(likePattern(search), likePattern(search));
  }
  if (["game", "console", "accessory"].includes(item_type)) {
    conditions.push("l.item_type = ?");
    params.push(item_type);
  }
  if (ACCESSORY_TYPES.includes(accessory_type)) {
    conditions.push("l.accessory_type = ?");
    params.push(accessory_type);
  }
  if (Number(platform_id) > 0) {
    // Aksesoris universal (tanpa platform) cocok dengan semua platform.
    conditions.push(item_type === "accessory" ? "(l.platform_id = ? OR l.platform_id IS NULL)" : "l.platform_id = ?");
    params.push(Number(platform_id));
  }
  if (["new", "like_new", "used"].includes(item_condition)) {
    conditions.push("l.item_condition = ?");
    params.push(item_condition);
  }
  if (Number(min_price) > 0) {
    conditions.push("l.price >= ?");
    params.push(Number(min_price));
  }
  if (Number(max_price) > 0) {
    conditions.push("l.price <= ?");
    params.push(Number(max_price));
  }
  if (Number(store_id) > 0) {
    conditions.push("l.store_id = ?");
    params.push(Number(store_id));
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const orderBy = SORT_OPTIONS[sort] ?? SORT_OPTIONS.newest;

  const [{ rows: items }, { rows: count }] = await Promise.all([
    query(`${listingSelect("available_listings")} ${where} ORDER BY ${orderBy}, l.id DESC LIMIT ${pagination.limit} OFFSET ${pagination.offset}`, params),
    query(`SELECT COUNT(*) AS total FROM available_listings l LEFT JOIN games g ON g.id = l.game_id ${where}`, params),
  ]);

  res.json({ items: await attachImages(items), pagination: buildPagination(pagination, count[0].total) });
};

export const getListing = async (req, res) => {
  const { rows } = await query(`${listingSelect("available_listings")} WHERE l.id = ?`, [parseId(req.params.id)]);
  if (rows.length === 0) throw notFound("LISTING_NOT_FOUND", "Item not found or no longer available");
  const [listing] = await attachImages(rows);
  res.json({ listing });
};
