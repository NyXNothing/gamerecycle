// Error yang sengaja kita lempar. `code` dipakai frontend untuk memilih pesan (ID/EN).
export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details; // opsional, mis. daftar field yang salah
  }
}

export const badRequest = (code, message) => new ApiError(400, code, message);
export const unauthorized = (code = "AUTH_REQUIRED", message = "Please log in first") =>
  new ApiError(401, code, message);
export const forbidden = (code = "FORBIDDEN", message = "You do not have access") =>
  new ApiError(403, code, message);
export const notFound = (code = "NOT_FOUND", message = "Data not found") =>
  new ApiError(404, code, message);
export const conflict = (code, message) => new ApiError(409, code, message);
