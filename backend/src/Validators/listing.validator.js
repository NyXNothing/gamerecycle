import { z } from "zod";
import { ACCESSORY_TYPES } from "../Utils/constants.js";

// Form upload (multipart) mengirim semua nilai sebagai teks, jadi angka di-coerce.
export const listingSchema = z
  .object({
    item_type: z.enum(["game", "console", "accessory"]),
    game_id: z.coerce.number().int().positive().optional(), // wajib jika item_type = game
    platform_id: z.coerce.number().int().positive().optional(), // wajib kecuali aksesoris universal
    accessory_type: z.enum(ACCESSORY_TYPES).optional(), // wajib jika item_type = accessory
    title: z.string().trim().min(3, "Title is too short").max(150),
    description: z.string().trim().min(10, "Description is too short").max(2000),
    price: z.coerce.number().int().min(1000, "Minimum price is Rp 1.000").max(100_000_000),
    stock: z.coerce.number().int().min(1).max(999),
    item_condition: z.enum(["new", "like_new", "used"]),
    // Saat mengubah barang: daftar URL foto lama yang tetap dipakai (teks JSON). Kosong/tidak dikirim = semua dipertahankan.
    keep_images: z.string().max(4000).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.item_type !== "accessory" && !data.platform_id) {
      ctx.addIssue({ code: "custom", path: ["platform_id"], message: "Platform is required" });
    }
    if (data.item_type === "accessory" && !data.accessory_type) {
      ctx.addIssue({ code: "custom", path: ["accessory_type"], message: "Accessory type is required" });
    }
  })
  // Kolom yang tidak relevan untuk jenis barangnya dikosongkan.
  .transform((data) => ({
    ...data,
    game_id: data.item_type === "game" ? data.game_id : undefined,
    accessory_type: data.item_type === "accessory" ? data.accessory_type : undefined,
  }));
