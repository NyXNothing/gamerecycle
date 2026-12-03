import { z } from "zod";

// Checkbox dari FormData dikirim sebagai teks "true" / "false".
const flag = z.enum(["true", "false"]).transform((value) => value === "true");

export const platformSchema = z.object({
  name: z.string().trim().min(2).max(80),
  category: z.enum(["pc", "console", "mobile"]),
  manufacturer: z.string().trim().max(80).optional(),
  release_year: z.coerce.number().int().min(1970).max(2100).optional(),
  remove_image: flag.optional(), // centang "hapus gambar saat ini"
});

export const gameSchema = z
  .object({
  name: z.string().trim().min(2).max(200),
  primary_genre: z.string().trim().min(2).max(50),
  rating: z.coerce.number().min(0).max(5).default(0),
  release_year: z.coerce.number().int().min(1970).max(2100),
  metacritic: z.coerce.number().int().min(0).max(100).optional(),
  playtime: z.coerce.number().int().min(0).default(0),
  game_type: z.enum(["Singleplayer", "Multiplayer", "Both"]).optional(),
  esrb_rating: z.string().trim().max(30).optional(),
  on_pc: flag.default(false),
  on_console: flag.default(false),
  on_mobile: flag.default(false),
  reference_price: z.coerce.number().int().min(10_000).max(10_000_000),
  description: z.string().trim().max(2000).optional(),
  })
  .refine((data) => data.on_pc || data.on_console || data.on_mobile, {
    message: "Choose at least one platform type",
    path: ["on_pc"],
  });

export const reviewSchema = z
  .object({
    decision: z.enum(["approve", "reject"]),
    note: z.string().trim().max(500).optional(),
  })
  .refine((data) => data.decision === "approve" || data.note, {
    message: "A note is required when rejecting an item",
    path: ["note"],
  });

export const userStatusSchema = z.object({ is_active: z.boolean() });
