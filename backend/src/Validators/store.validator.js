import { z } from "zod";

export const storeSchema = z.object({
  name: z.string().trim().min(3, "Store name is too short").max(80),
  description: z.string().trim().max(1000).default(""),
  city: z.string().trim().max(80).optional(),
});
