import { query } from "../Config/database.js";
import { badRequest, notFound } from "../Utils/ApiError.js";
import { parseId } from "../Utils/params.js";

const readCart = async (userId) => {
  const { rows } = await query(
    `SELECT c.listing_id, c.quantity, l.title, l.price, l.stock, l.item_type, l.accessory_type,
            s.id AS store_id, s.name AS store_name,
            p.name AS platform_name, p.image_url AS platform_image_url,
            g.primary_genre AS game_genre,
            (SELECT url FROM listing_images i WHERE i.listing_id = l.id ORDER BY i.position, i.id LIMIT 1) AS image,
            (l.status = 'approved' AND l.stock > 0 AND u.is_active = 1) AS available
       FROM cart_items c
       JOIN listings l   ON l.id = c.listing_id
       JOIN stores s     ON s.id = l.store_id
       JOIN users u      ON u.id = s.owner_id
       LEFT JOIN platforms p ON p.id = l.platform_id
       LEFT JOIN games g ON g.id = l.game_id
      WHERE c.user_id = ?
      ORDER BY l.title`,
    [userId]
  );

  // Hasil perbandingan di MySQL berupa 1/0, diubah menjadi true/false.
  const items = rows.map((row) => ({ ...row, available: Boolean(row.available) }));
  const ready = items.filter((item) => item.available && item.quantity <= item.stock);

  return {
    items,
    subtotal: ready.reduce((sum, item) => sum + item.price * item.quantity, 0),
    can_checkout: items.length > 0 && ready.length === items.length,
  };
};

export const getCart = async (req, res) => {
  res.json(await readCart(req.user.id));
};

export const addToCart = async (req, res) => {
  const { listing_id, quantity } = req.body;

  const { rows } = await query(
    `SELECT l.stock, s.owner_id
       FROM available_listings l JOIN stores s ON s.id = l.store_id
      WHERE l.id = ?`,
    [listing_id]
  );
  const listing = rows[0];
  if (!listing) throw notFound("LISTING_NOT_FOUND", "Item not found or no longer available");
  if (listing.owner_id === req.user.id) throw badRequest("OWN_LISTING", "You cannot buy your own item");

  // Jumlah di keranjang tidak boleh melebihi stok.
  await query(
    `INSERT INTO cart_items (user_id, listing_id, quantity) VALUES (?, ?, LEAST(?, ?))
     ON DUPLICATE KEY UPDATE quantity = LEAST(quantity + ?, ?)`,
    [req.user.id, listing_id, quantity, listing.stock, quantity, listing.stock]
  );
  res.status(201).json(await readCart(req.user.id));
};

export const updateCartItem = async (req, res) => {
  const result = await query("UPDATE cart_items SET quantity = ? WHERE user_id = ? AND listing_id = ?", [
    req.body.quantity,
    req.user.id,
    parseId(req.params.listingId),
  ]);
  if (result.rowCount === 0) throw notFound("CART_ITEM_NOT_FOUND", "Item is not in your cart");
  res.json(await readCart(req.user.id));
};

export const removeCartItem = async (req, res) => {
  await query("DELETE FROM cart_items WHERE user_id = ? AND listing_id = ?", [req.user.id, parseId(req.params.listingId)]);
  res.json(await readCart(req.user.id));
};
