import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import multer from "multer";
import { env } from "../Config/env.js";
import { badRequest } from "../Utils/ApiError.js";
import { MAX_PHOTOS_PER_LISTING, MAX_UPLOAD_MB } from "../Utils/constants.js";

export const uploadPath = path.resolve(env.uploadDir);
fs.mkdirSync(uploadPath, { recursive: true });

const EXTENSION_BY_MIME = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };
const MAX_FILE_SIZE = MAX_UPLOAD_MB * 1024 * 1024; // 4 MB per foto
const MAX_PHOTOS = MAX_PHOTOS_PER_LISTING;

const uploader = multer({
  storage: multer.diskStorage({
    destination: uploadPath,
    // Nama file diacak agar tidak bisa ditebak dan tidak bentrok.
    filename: (req, file, cb) => cb(null, crypto.randomUUID() + EXTENSION_BY_MIME[file.mimetype]),
  }),
  limits: { fileSize: MAX_FILE_SIZE, files: MAX_PHOTOS },
  fileFilter: (req, file, cb) =>
    EXTENSION_BY_MIME[file.mimetype]
      ? cb(null, true)
      : cb(badRequest("IMAGE_TYPE_INVALID", "Only JPG, PNG, or WEBP images are allowed")),
});

// Tipe file dari browser bisa dipalsukan, jadi kita cek juga isi (magic bytes) file-nya.
const looksLikeImage = (head) =>
  (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) || // JPEG
  (head[0] === 0x89 && head.toString("ascii", 1, 4) === "PNG") || // PNG
  (head.toString("ascii", 0, 4) === "RIFF" && head.toString("ascii", 8, 12) === "WEBP"); // WEBP

export const publicUrlOf = (file) => `/uploads/${file.filename}`;

export const deleteUploadedFiles = async (urls) => {
  const localFiles = urls.filter((url) => url?.startsWith("/uploads/"));
  await Promise.all(
    localFiles.map((url) => fs.promises.rm(path.join(uploadPath, path.basename(url)), { force: true }))
  );
};

const verifyImages = async (req, res, next) => {
  const files = req.files ?? (req.file ? [req.file] : []);
  const heads = await Promise.all(
    files.map(async (file) => {
      const handle = await fs.promises.open(file.path, "r");
      const buffer = Buffer.alloc(12);
      await handle.read(buffer, 0, 12, 0);
      await handle.close();
      return buffer;
    })
  );

  if (heads.some((head) => !looksLikeImage(head))) {
    await deleteUploadedFiles(files.map(publicUrlOf));
    throw badRequest("IMAGE_TYPE_INVALID", "The uploaded file is not a valid image");
  }
  next();
};

// Validasi tambahan: cek dimensi gambar (max 4000x4000) dan ukuran file per gambar
const verifyImageDimensions = async (req, res, next) => {
  const files = req.files ?? (req.file ? [req.file] : []);
  const sharp = await import("sharp").catch(() => null);

  if (!sharp) {
    console.warn("sharp not available, skipping dimension check");
    return next();
  }

  for (const file of files) {
    try {
      const metadata = await sharp.default(file.path).metadata();
      if (metadata.width > 4000 || metadata.height > 4000) {
        await deleteUploadedFiles(files.map(publicUrlOf));
        throw badRequest("IMAGE_TOO_LARGE", "Image dimensions must not exceed 4000x4000 pixels");
      }
    } catch (error) {
      if (error.status === 400) throw error;
      // Ignore other errors (e.g., corrupted image)
    }
  }
  next();
};

// Dipakai di route: upload foto produk (maks 4) atau cover game (1 file).
export const uploadListingPhotos = [uploader.array("images", MAX_PHOTOS), verifyImages, verifyImageDimensions];
export const uploadGameCover = [uploader.single("cover"), verifyImages, verifyImageDimensions];
export const uploadPlatformImage = [uploader.single("image"), verifyImages, verifyImageDimensions];
