import { Outlet } from "react-router-dom";
import { ThemeProvider } from "@/Contexts/ThemeContext";
import { LanguageProvider } from "@/Contexts/LanguageContext";
import { ToastProvider } from "@/Contexts/ToastContext";
import { AuthProvider } from "@/Contexts/AuthContext";
import { WishlistProvider } from "@/Contexts/WishlistContext";
import { CartProvider } from "@/Contexts/CartContext";

// Semua "state global" aplikasi dibungkus di sini, lalu dipasang di route paling atas.
const AppProviders = () => (
  <ThemeProvider>
    <LanguageProvider>
      <ToastProvider>
        <AuthProvider>
          <WishlistProvider>
            <CartProvider>
              <Outlet />
            </CartProvider>
          </WishlistProvider>
        </AuthProvider>
      </ToastProvider>
    </LanguageProvider>
  </ThemeProvider>
);

export default AppProviders;
