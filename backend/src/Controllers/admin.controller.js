import { query } from "../Config/database.js";
import { badRequest, notFound } from "../Utils/ApiError.js";
import { parseId } from "../Utils/params.js";
import { buildPagination, likePattern, readPagination, readText } from "../Utils/pagination.js";
import { attachImages, listingSelect } from "../Services/queries.js";
import { env } from "../Config/env.js";

// ---------- Ringkasan platform ----------
export const getStats = async (req, res) => {
  const [people, catalog, listings, sales] = await Promise.all([
    query(`SELECT (SELECT COUNT(*) FROM users WHERE role = 'user') AS users,
                  (SELECT COUNT(*) FROM stores) AS stores`),
    query(`SELECT (SELECT COUNT(*) FROM games) AS games,
                  (SELECT COUNT(*) FROM platforms) AS platforms`),
    query(`SELECT status, COUNT(*) AS count FROM listings GROUP BY status`),
    query(`SELECT COUNT(DISTINCT order_id) AS orders,
                  COALESCE(SUM(unit_price * quantity), 0) AS gross_sales,
                  COALESCE(SUM(admin_fee), 0) AS admin_revenue
             FROM order_items`),
  ]);

  res.json({
    ...people.rows[0],
    ...catalog.rows[0],
    ...sales.rows[0],
    admin_fee_percent: env.adminFeePercent,
    listings_by_status: Object.fromEntries(listings.rows.map((row) => [row.status, row.count])),
  });
};

// ---------- Cek kelayakan barang ----------
export const listListingsForReview = async (req, res) => {
  const status = ["pending", "approved", "rejected"].includes(req.query.status) ? req.query.status : "pending";

  const { rows } = await query(
    `SELECT item.*, owner.name AS owner_name, owner.email AS owner_email
       FROM (${listingSelect()}) item
       JOIN stores st ON st.id = item.store_id
       JOIN users owner ON owner.id = st.owner_id
      WHERE item.status = ?
      ORDER BY item.created_at ASC, item.id ASC`,
    [status]
  );
  res.json({ items: await attachImages(rows) });
};

export const reviewListing = async (req, res) => {
  const { decision, note } = req.body;
  const listingId = parseId(req.params.id);
  const status = decision === "approve" ? "approved" : "rejected";

  const result = await query(
    `UPDATE listings
        SET status = ?, review_note = ?, reviewed_by = ?, reviewed_at = NOW()
      WHERE id = ? AND status <> 'archived'`,
    [status, note ?? null, req.user.id, listingId]
  );
  if (result.rowCount === 0) throw notFound("LISTING_NOT_FOUND", "Item not found");
  res.json({ listing: { id: listingId, status } });
};

// ---------- Kelola pengguna ----------
export const listUsers = async (req, res) => {
  const pagination = readPagination(req.query, 20);
  const search = readText(req.query.search);
  const pattern = search ? likePattern(search) : null;

  const [{ rows: items }, { rows: count }] = await Promise.all([
    query(
      `SELECT u.id, u.name, u.email, u.role, u.is_active, u.created_at,
              s.name AS store_name,
              (SELECT COUNT(*) FROM listings l WHERE l.store_id = s.id AND l.status <> 'archived') AS listing_count
         FROM users u LEFT JOIN stores s ON s.owner_id = u.id
        WHERE (? IS NULL OR u.name LIKE ? OR u.email LIKE ?)
        ORDER BY u.created_at DESC, u.id DESC
        LIMIT ${pagination.limit} OFFSET ${pagination.offset}`,
      [pattern, pattern, pattern]
    ),
    query(`SELECT COUNT(*) AS total FROM users u WHERE (? IS NULL OR u.name LIKE ? OR u.email LIKE ?)`, [pattern, pattern, pattern]),
  ]);

  res.json({ items, pagination: buildPagination(pagination, count[0].total) });
};

// Suspend / aktifkan user. Admin tidak bisa mensuspend dirinya sendiri atau admin lain.
export const setUserStatus = async (req, res) => {
  const userId = parseId(req.params.id);
  if (userId === req.user.id) throw badRequest("CANNOT_EDIT_SELF", "You cannot change your own status");

  const result = await query("UPDATE users SET is_active = ? WHERE id = ? AND role = 'user'", [req.body.is_active, userId]);
  if (result.rowCount === 0) throw notFound("USER_NOT_FOUND", "User not found");
  res.json({ user: { id: userId, is_active: req.body.is_active } });
};
