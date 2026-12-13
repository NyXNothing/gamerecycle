import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { clearAuth, getStoredAuth, saveAuth } from "@/Services/api";
import * as authService from "@/Services/authService";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [auth, setAuth] = useState(getStoredAuth); // { token, user } atau null
  const [checking, setChecking] = useState(Boolean(getStoredAuth()?.token));

  const persist = useCallback((next) => {
    saveAuth(next);
    setAuth(next);
  }, []);

  const logout = useCallback(() => {
    clearAuth();
    setAuth(null);
  }, []);

  // Saat aplikasi dibuka: pastikan token tersimpan masih berlaku.
  useEffect(() => {
    const stored = getStoredAuth();
    if (!stored?.token) return;

    authService
      .getMe()
      .then(({ user }) => persist({ token: stored.token, user }))
      .catch((error) => {
        // Keluar hanya jika server benar-benar menolak token (kedaluwarsa / akun disuspend).
        // Gangguan sementara (jaringan putus, terlalu banyak request) tidak boleh membuat pengguna logout.
        if (error.status === 401 || error.status === 403) logout();
      })
      .finally(() => setChecking(false));
  }, [persist, logout]);

  // API menjawab 401 (token kedaluwarsa / akun disuspend) -> otomatis keluar.
  useEffect(() => {
    window.addEventListener("gamerecycle:unauthorized", logout);
    return () => window.removeEventListener("gamerecycle:unauthorized", logout);
  }, [logout]);

  const login = async (email, password) => {
    const data = await authService.login(email, password);
    persist({ token: data.token, user: data.user });
    return data.user;
  };

  const register = async (name, email, password) => {
    const data = await authService.register(name, email, password);
    if (data?.token && data?.user) {
      saveAuth(data);
      setUser(data.user);
    }
    return data;
  };

  const verifyEmail = async (token) => {
  const data = await api.post("/auth/verify-email", { token });
  if (data?.token && data?.user) {
    saveAuth(data);
    setUser(data.user);
  }
  return data;
};

  // Dipanggil setelah user membuka toko, supaya menu "Toko saya" langsung muncul.
  const refreshUser = useCallback(async () => {
    const { user } = await authService.getMe();
    persist({ token: getStoredAuth().token, user });
  }, [persist]);

  const user = auth?.user ?? null;
  const value = useMemo(
    () => ({
      user,
      checking,
      isAdmin: user?.role === "admin",
      hasStore: Boolean(user?.store_id),
      login,
      register,
      logout,
      refreshUser,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user, checking, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
