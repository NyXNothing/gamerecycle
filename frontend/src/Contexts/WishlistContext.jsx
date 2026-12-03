import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/Contexts/AuthContext";
import { useLanguage } from "@/Contexts/LanguageContext";
import { useToast } from "@/Contexts/ToastContext";
import * as shopService from "@/Services/shopService";

const WishlistContext = createContext(null);
const NO_IDS = new Set();

export const WishlistProvider = ({ children }) => {
  const { user } = useAuth();
  const { t, errorMessage } = useLanguage();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  // Disimpan bersama id pemiliknya, supaya data user lama tidak bocor ke user yang baru login.
  const [state, setState] = useState({ userId: null, ids: NO_IDS });

  useEffect(() => {
    if (!user) return;
    shopService
      .getWishlist()
      .then(({ items }) => setState({ userId: user.id, ids: new Set(items.map((game) => game.id)) }))
      .catch(() => {});
  }, [user]);

  const ids = state.userId === user?.id ? state.ids : NO_IDS;

  const toggle = useCallback(
    async (gameId) => {
      if (!user) {
        toast.info(t("auth.loginFirst"));
        navigate("/login", { state: { from: location.pathname } });
        return;
      }

      const wasSaved = ids.has(gameId);
      try {
        if (wasSaved) await shopService.removeFromWishlist(gameId);
        else await shopService.addToWishlist(gameId);

        const next = new Set(ids);
        if (wasSaved) next.delete(gameId);
        else next.add(gameId);
        setState({ userId: user.id, ids: next });
        toast.success(t(wasSaved ? "wishlist.removed" : "wishlist.added"));
      } catch (error) {
        toast.error(errorMessage(error));
      }
    },
    [user, ids, toast, t, errorMessage, navigate, location.pathname]
  );

  const value = useMemo(() => ({ isWishlisted: (gameId) => ids.has(gameId), toggle, count: ids.size }), [ids, toggle]);
  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useWishlist = () => useContext(WishlistContext);
