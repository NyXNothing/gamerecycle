import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, clearAuth, getStoredAuth, saveAuth } from "@/Services/api";
import * as authService from "@/Services/authService";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [auth, setAuth] = useState(getStoredAuth);
  const [checking, setChecking] = useState(Boolean(getStoredAuth()?.token));

  const persist = useCallback((next) => {
    saveAuth(next);
    setAuth(next);
  }, []);

  const logout = useCallback(() => {
    clearAuth();
    setAuth(null);
  }, []);

  useEffect(() => {
    const stored = getStoredAuth();
    if (!stored?.token) return;

    authService
      .getMe()
      .then(({ user }) => persist({ token: stored.token, user }))
      .catch((error) => {
        if (error.status === 401 || error.status === 403) logout();
      })
      .finally(() => setChecking(false));
  }, [persist, logout]);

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
      persist({ token: data.token, user: data.user });
    }
    return data;
  };

  const verifyEmail = async (token, otp) => {
    const data = await api.post("/auth/verify-email", { token, otp });
    if (data?.token && data?.user) {
      persist({ token: data.token, user: data.user });
    }
    return data;
  };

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
      verifyEmail,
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
