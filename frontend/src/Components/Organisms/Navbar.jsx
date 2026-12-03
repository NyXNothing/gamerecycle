import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Heart, LogOut, Package, Shield, ShoppingCart, Store } from "lucide-react";
import Button from "@/Components/Atoms/Button";
import BrandLogo from "@/Components/Molecules/BrandLogo";
import LanguageSwitcher from "@/Components/Molecules/LanguageSwitcher";
import ThemeToggle from "@/Components/Molecules/ThemeToggle";
import NavSearch from "@/Components/Organisms/NavSearch";
import { useAuth } from "@/Contexts/AuthContext";
import { useCart } from "@/Contexts/CartContext";
import { useLanguage } from "@/Contexts/LanguageContext";
import { useWishlist } from "@/Contexts/WishlistContext";

const linkClass = ({ isActive }) =>
  `rounded-md px-3 py-1.5 text-sm font-semibold transition ${isActive ? "bg-white/15 text-white" : "text-white/70 hover:text-white"}`;

const CountBubble = ({ count }) =>
  count > 0 && (
    <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-lemon px-1 text-[11px] font-bold text-night">
      {count}
    </span>
  );

const UserMenu = () => {
  const { t } = useLanguage();
  const { user, isAdmin, hasStore, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  // Tutup menu saat klik di luar.
  useEffect(() => {
    const close = (event) => !menuRef.current?.contains(event.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const itemClass = "flex w-full cursor-pointer items-center gap-2 px-4 py-2 text-left text-sm text-ink hover:bg-paper";
  const go = (path) => {
    setOpen(false);
    navigate(path);
  };

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label={user.name}
        className="grid h-9 w-9 cursor-pointer place-items-center rounded-full bg-lemon font-display font-bold text-night"
      >
        {user.name.charAt(0).toUpperCase()}
      </button>

      {open && (
        <div className="absolute right-0 z-30 mt-2 w-56 overflow-hidden rounded-xl border border-line bg-surface shadow-xl">
          <div className="border-b border-line px-4 py-3">
            <p className="truncate font-semibold">{user.name}</p>
            <p className="truncate text-xs text-muted">{user.email}</p>
          </div>
          <button className={itemClass} onClick={() => go("/orders")}><Package size={16} /> {t("nav.orders")}</button>
          <button className={itemClass} onClick={() => go(hasStore ? "/seller" : "/sell/open")}>
            <Store size={16} /> {hasStore ? t("nav.myStore") : t("nav.openStore")}
          </button>
          {isAdmin && (
            <button className={itemClass} onClick={() => go("/admin")}><Shield size={16} /> {t("nav.admin")}</button>
          )}
          <button className={`${itemClass} border-t border-line text-coral`} onClick={() => { setOpen(false); logout(); navigate("/"); }}>
            <LogOut size={16} /> {t("nav.logout")}
          </button>
        </div>
      )}
    </div>
  );
};

const Navbar = () => {
  const { t } = useLanguage();
  const { user } = useAuth();
  const { count: cartCount } = useCart();
  const { count: wishlistCount } = useWishlist();

  return (
    <header className="sticky top-0 z-20 bg-night text-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link to="/" aria-label="GameRecycle" className="text-xl">
          <BrandLogo size={40} />
        </Link>

        <nav className="order-last flex w-full gap-1 sm:order-none sm:w-auto">
          <NavLink to="/games" className={linkClass}>{t("nav.games")}</NavLink>
          <NavLink to="/market" className={linkClass}>{t("nav.market")}</NavLink>
          <NavLink to="/accessories" className={linkClass}>{t("nav.accessories")}</NavLink>
        </nav>

        <NavSearch />

        <div className="ml-auto flex items-center gap-3">
          <LanguageSwitcher />
          <ThemeToggle />
          <Link to="/wishlist" aria-label={t("nav.wishlist")} className="relative p-1.5 text-white/80 hover:text-white">
            <Heart size={22} /> <CountBubble count={wishlistCount} />
          </Link>
          <Link to="/cart" aria-label={t("nav.cart")} className="relative p-1.5 text-white/80 hover:text-white">
            <ShoppingCart size={22} /> <CountBubble count={cartCount} />
          </Link>
          {user ? (
            <UserMenu />
          ) : (
            <Button to="/login" variant="accent" size="sm">{t("nav.login")}</Button>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
