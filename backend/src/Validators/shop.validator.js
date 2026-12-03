import { z } from "zod";

export const addToCartSchema = z.object({
  listing_id: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().min(1).max(99).default(1),
});

export const updateCartSchema = z.object({
  quantity: z.coerce.number().int().min(1).max(99),
});

export const checkoutSchema = z.object({
  shipping_name: z.string().trim().min(2).max(100),
  shipping_phone: z.string().trim().regex(/^[0-9+\-\s]{8,30}$/, "Invalid phone number"),
  shipping_address: z.string().trim().min(10, "Address is too short").max(500),
  payment_method: z.enum(["midtrans", "cod"]),
});

export const withdrawalSchema = z.object({
  bank_name: z.string().trim().min(2).max(100),
  bank_account: z.string().trim().regex(/^\d{10,16}$/, "Invalid bank account number"),
  account_holder: z.string().trim().min(3).max(100),
  amount: z.coerce.number().int().positive().optional(),
});
