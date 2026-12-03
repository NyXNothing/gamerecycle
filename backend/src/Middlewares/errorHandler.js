import multer from "multer";
import { ApiError } from "../Utils/ApiError.js";
import { deleteUploadedFiles, publicUrlOf } from "./upload.js";

export const notFoundHandler = (req, res) => {
  res.status(404).json({ error: { code: "ROUTE_NOT_FOUND", message: "Endpoint not found" } });
};

// Semua error dari seluruh aplikasi berakhir di sini dengan format yang sama:
// { error: { code, message, details? } }
export const errorHandler = (error, req, res, next) => {
  if (res.headersSent) return next(error);

  // Request gagal -> foto yang sudah terlanjur di-upload dibuang agar tidak menumpuk.
  const files = req.files ?? (req.file ? [req.file] : []);
  if (files.length > 0) deleteUploadedFiles(files.map(publicUrlOf)).catch(() => {});

  const send = (status, code, message, details) =>
    res.status(status).json({ error: { code, message, details } });

  if (error instanceof ApiError) return send(error.status, error.code, error.message, error.details);

  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") return send(400, "IMAGE_TOO_LARGE", error.message);
    if (error.code === "LIMIT_UNEXPECTED_FILE" || error.code === "LIMIT_FILE_COUNT") {
      return send(400, "TOO_MANY_PHOTOS", error.message);
    }
    return send(400, "UPLOAD_ERROR", error.message);
  }

  if (error.type === "entity.parse.failed") return send(400, "INVALID_JSON", "Request body is not valid JSON");

  // Kode error MySQL.
  if (error.code === "ER_DUP_ENTRY") return send(409, "DUPLICATE", "This data already exists");
  if (error.code === "ER_ROW_IS_REFERENCED_2") return send(409, "IN_USE", "This data is still used elsewhere");
  if (error.code === "ER_NO_REFERENCED_ROW_2") return send(400, "INVALID_REFERENCE", "A related item does not exist");
  if (error.code === "ER_CHECK_CONSTRAINT_VIOLATED") return send(400, "VALIDATION_ERROR", "Some fields are invalid");

  console.error(error);
  return send(500, "SERVER_ERROR", "Something went wrong on our side");
};
