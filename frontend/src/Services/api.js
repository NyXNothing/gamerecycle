// Pembungkus fetch: menambah token login, mengubah error API menjadi ApiError,
// dan menyiapkan URL foto.

const API_ORIGIN = import.meta.env.VITE_API_URL ?? "";
const AUTH_KEY = "gamerecycle_auth";

export const getStoredAuth = () => {
  try {
    return JSON.parse(localStorage.getItem(AUTH_KEY)) ?? null;
  } catch {
    return null;
  }
};
export const saveAuth = (auth) => localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
export const clearAuth = () => localStorage.removeItem(AUTH_KEY);

// "/uploads/abc.jpg" -> URL lengkap yang bisa dipakai di <img>.
// Foto upload ("/uploads/abc.jpg") diberi alamat API; gambar dari luar (RAWG) sudah berupa URL penuh.
export const assetUrl = (path) => {
  if (!path) return null;
  return /^https?:\/\//.test(path) ? path : `${API_ORIGIN}${path}`;
};

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const request = async (method, path, { body, params } = {}) => {
  const url = new URL(`${API_ORIGIN}/api${path}`, window.location.origin);
  Object.entries(params ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, value);
  });

  const headers = {};
  const token = getStoredAuth()?.token;
  if (token) headers.Authorization = `Bearer ${token}`;

  const isForm = body instanceof FormData; // upload foto: biarkan browser mengatur Content-Type
  if (body && !isForm) headers["Content-Type"] = "application/json";

  let response;
  try {
    response = await fetch(url, { method, headers, body: isForm ? body : body && JSON.stringify(body) });
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", "Cannot reach the server");
  }

  const data = response.status === 204 ? null : await response.json().catch(() => null);

  if (!response.ok) {
    const error = data?.error ?? {};
    // Token kedaluwarsa/tidak valid: beri tahu AuthContext agar logout otomatis.
    if (response.status === 401 && token) window.dispatchEvent(new Event("gamerecycle:unauthorized"));
    throw new ApiError(response.status, error.code ?? "SERVER_ERROR", error.message ?? "Request failed", error.details);
  }
  return data;
};

export const api = {
  get: (path, params) => request("GET", path, { params }),
  post: (path, body) => request("POST", path, { body }),
  put: (path, body) => request("PUT", path, { body }),
  patch: (path, body) => request("PATCH", path, { body }),
  delete: (path) => request("DELETE", path),
};
