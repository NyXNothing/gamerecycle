import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/Contexts/AuthContext";
import { useLanguage } from "@/Contexts/LanguageContext";
import { useToast } from "@/Contexts/ToastContext";
import * as shopService from "@/Services/shopService";

const CartContext = createContext(null);
const EMPTY_CART = { items: [], subtotal: 0, can_checkout: false };

export const CartProvider = ({ children }) => {
  const { user } = useAuth();
  const { t, errorMessage } = useLanguage();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [state, setState] = useState({ userId: null, cart: EMPTY_CART });

  useEffect(() => {
    if (!user) return;
    shopService
      .getCart()
      .then((cart) => setState({ userId: user.id, cart }))
      .catch(() => {});
  }, [user]);

  const cart = state.userId === user?.id ? state.cart : EMPTY_CART;

  // Semua aksi keranjang: jalankan API, simpan hasilnya, tampilkan pesan jika gagal.
  const run = useCallback(
    async (action, successMessage) => {
      if (!user) {
        toast.info(t("auth.loginFirst"));
        navigate("/login", { state: { from: location.pathname } });
        return false;
      }
      try {
        const nextCart = await action();
        setState({ userId: user.id, cart: nextCart });
        if (successMessage) toast.success(successMessage);
        return true;
      } catch (error) {
        toast.error(errorMessage(error));
        return false;
      }
    },
    [user, toast, t, errorMessage, navigate, location.pathname]
  );

  const value = useMemo(
    () => ({
      ...cart,
      count: cart.items.reduce((sum, item) => sum + item.quantity, 0),
      addItem: (listingId, quantity = 1) => run(() => shopService.addToCart(listingId, quantity), t("cart.added")),
      setQuantity: (listingId, quantity) => run(() => shopService.updateCartItem(listingId, quantity)),
      removeItem: (listingId) => run(() => shopService.removeCartItem(listingId)),
      clear: () => setState((current) => ({ ...current, cart: EMPTY_CART })),
    }),
    [cart, run, t]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useCart = () => useContext(CartContext);
