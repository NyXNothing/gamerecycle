import { query } from "../Config/database.js";
import { notFound } from "../Utils/ApiError.js";
import { parseId } from "../Utils/params.js";
import { GAME_SELECT } from "../Services/queries.js";

export const listWishlist = async (req, res) => {
  const { rows } = await query(
    `${GAME_SELECT}
      JOIN wishlist_items w ON w.game_id = g.id
     WHERE w.user_id = ?
     ORDER BY w.created_at DESC`,
    [req.user.id]
  );
  res.json({ items: rows });
};

export const addToWishlist = async (req, res) => {
  const gameId = parseId(req.params.gameId);

  const game = await query("SELECT 1 FROM games WHERE id = ?", [gameId]);
  if (game.rowCount === 0) throw notFound("GAME_NOT_FOUND", "Game not found");

  // INSERT IGNORE: menambah dua kali tidak menimbulkan error.
  await query("INSERT IGNORE INTO wishlist_items (user_id, game_id) VALUES (?, ?)", [req.user.id, gameId]);
  res.status(201).json({ game_id: gameId });
};

export const removeFromWishlist = async (req, res) => {
  await query("DELETE FROM wishlist_items WHERE user_id = ? AND game_id = ?", [req.user.id, parseId(req.params.gameId)]);
  res.status(204).end();
};
