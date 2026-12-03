import { query } from "../Config/database.js";

// Potongan SQL yang dipakai di banyak tempat, supaya bentuk datanya selalu seragam.

// Game + jumlah penawaran dan harga termurah dari penjual.
export const GAME_SELECT = `
  SELECT g.id, g.name, g.primary_genre, g.rating, g.ratings_count,
         g.release_year, g.metacritic, g.playtime, g.genre_count, g.game_type,
         g.platform_count, g.on_pc, g.on_console, g.on_mobile, g.esrb_rating,
         g.reference_price, g.description, g.cover_url,
         COALESCE(o.offer_count, 0) AS offer_count, o.lowest_price
    FROM games g
    LEFT JOIN (
      SELECT game_id, COUNT(*) AS offer_count, MIN(price) AS lowest_price
        FROM available_listings
       WHERE game_id IS NOT NULL
       GROUP BY game_id
    ) o ON o.game_id = g.id`;

// Listing lengkap dengan platform, toko, dan game. Foto ditambahkan terpisah lewat attachImages().
// `source` bisa "listings" (semua) atau "available_listings" (yang tampil di marketplace).
export const listingSelect = (source = "listings") => `
  SELECT l.id, l.item_type, l.accessory_type, l.game_id, l.platform_id, l.title, l.description,
         l.price, l.stock, l.item_condition, l.status, l.review_note, l.created_at,
         p.name AS platform_name, p.category AS platform_category, p.image_url AS platform_image_url,
         s.id AS store_id, s.name AS store_name, s.city AS store_city,
         g.name AS game_name, g.primary_genre AS game_genre,
         g.on_pc AS game_on_pc, g.on_console AS game_on_console, g.on_mobile AS game_on_mobile
    FROM ${source} l
    LEFT JOIN platforms p ON p.id = l.platform_id
    JOIN stores s         ON s.id = l.store_id
    LEFT JOIN games g     ON g.id = l.game_id`;

// Menambahkan `images` (daftar URL foto, urut) ke setiap listing dengan satu query tambahan.
export const attachImages = async (listings) => {
  if (listings.length === 0) return listings;

  const { rows } = await query(
    "SELECT listing_id, url FROM listing_images WHERE listing_id IN (?) ORDER BY position, id",
    [listings.map((listing) => listing.id)]
  );

  const imagesByListing = new Map();
  for (const { listing_id, url } of rows) {
    if (!imagesByListing.has(listing_id)) imagesByListing.set(listing_id, []);
    imagesByListing.get(listing_id).push(url);
  }
  return listings.map((listing) => ({ ...listing, images: imagesByListing.get(listing.id) ?? [] }));
};
