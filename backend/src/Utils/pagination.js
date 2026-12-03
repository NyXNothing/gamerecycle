// Ubah ?page=2&limit=12 menjadi angka yang aman dipakai di SQL (LIMIT/OFFSET).
export const readPagination = (queryString, defaultLimit = 12) => {
  const page = Math.max(1, parseInt(queryString.page, 10) || 1);
  const limit = Math.min(48, Math.max(1, parseInt(queryString.limit, 10) || defaultLimit));
  return { page, limit, offset: (page - 1) * limit };
};

export const buildPagination = ({ page, limit }, total) => ({
  page,
  limit,
  total,
  total_pages: Math.max(1, Math.ceil(total / limit)),
});

// Escape karakter spesial LIKE (% dan _) supaya pencarian pengguna dianggap teks biasa.
export const likePattern = (text) => `%${String(text).replace(/[\\%_]/g, "\\$&")}%`;

// Ambil teks dari query string dengan aman: bukan teks -> "", spasi di tepi dibuang.
export const readText = (value) => (typeof value === "string" ? value.trim() : "");
