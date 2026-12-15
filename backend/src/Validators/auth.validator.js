import { z } from "zod";

const email = z.email("Invalid email").max(150).transform((value) => value.toLowerCase());
const password = z.string().min(8, "Password must be at least 8 characters").max(72);

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(100),
  email,
  password,
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required"),
});

// `lang` menentukan bahasa email yang dikirim.
export const forgotPasswordSchema = z.object({
  email,
  lang: z.enum(["id", "en"]).default("id"),
});

export const resetPasswordSchema = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/, "Invalid token"),
  password,
});

export const verifyEmailSchema = z.object({
  token: z.string().min(10, "Invalid verification token"),
  otp: z.string().trim().regex(/^\d{6}$/, "Kode OTP harus 6 digit angka"),
});