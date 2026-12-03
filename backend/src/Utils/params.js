import { badRequest } from "./ApiError.js";

// Ubah parameter URL (string) menjadi id angka yang valid.
export const parseId = (value) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) throw badRequest("INVALID_ID", "Invalid id");
  return id;
};
