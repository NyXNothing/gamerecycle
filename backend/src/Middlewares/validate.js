import { ApiError } from "../Utils/ApiError.js";

// Cek req.body dengan skema zod. Kalau salah, kirim daftar field yang bermasalah.
export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);

  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));
    throw new ApiError(400, "VALIDATION_ERROR", "Some fields are invalid", details);
  }

  req.body = result.data; // sudah bersih & tipe datanya benar
  next();
};
