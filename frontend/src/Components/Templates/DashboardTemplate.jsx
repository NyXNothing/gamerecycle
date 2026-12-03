import { Link, NavLink, Outlet } from "react-router-dom";
import { ClipboardCheck, Gamepad2, LayoutDashboard, Package, Settings, Tag, Users, Monitor, Banknote, CreditCard } from "lucide-react";
import BrandLogo from "@/Components/Molecules/BrandLogo";
import LanguageSwitcher from "@/Components/Molecules/LanguageSwitcher";
import ThemeToggle from "@/Components/Molecules/ThemeToggle";
import { useAuth } from "@/Contexts/AuthContext";
import { useLanguage } from "@/Contexts/LanguageContext";

const MENUS = {
  admin: [
    { to: "/admin/dashboard", label: "admin.menu.dashboard", icon: LayoutDashboard },
    { to: "/admin/review", label: "admin.menu.review", icon: ClipboardCheck },
    { to: "/admin/games", label: "admin.menu.games", icon: Gamepad2 },
    { to: "/admin/platforms", label: "admin.menu.platforms", icon: Monitor },
    { to: "/admin/users", label: "admin.menu.users", icon: Users },
    { to: "/admin/withdrawals", label: "admin.menu.withdrawals", icon: CreditCard },
  ],
  seller: [
    { to: "/seller/overview", label: "seller.menu.overview", icon: LayoutDashboard },
    { to: "/seller/listings", label: "seller.menu.listings", icon: Tag },
    { to: "/seller/orders", label: "seller.menu.orders", icon: Package },
    { to: "/seller/withdrawal", label: "seller.menu.withdrawals", icon: Banknote },
    { to: "/seller/store", label: "seller.menu.store", icon: Settings },
  ],
};

const linkClass = ({ isActive }) =>
  `flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
    isActive ? "bg-lemon text-night" : "text-white/75 hover:bg-white/10 hover:text-white"
  }`;

// Kerangka panel Admin dan panel Penjual: sidebar + header + isi halaman.
const DashboardTemplate = ({ area }) => {
  const { t } = useLanguage();
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-paper lg:flex">
      <aside className="bg-night p-3 text-white lg:sticky lg:top-0 lg:h-screen lg:w-60 lg:shrink-0 lg:p-4">
        <Link to="/" aria-label="GameRecycle" className="mb-3 block px-2 text-lg lg:mb-6">
          <BrandLogo size={34} />
        </Link>
        <nav className="flex gap-1 overflow-x-auto lg:flex-col" aria-label={t(`${area}.title`)}>
          {MENUS[area].map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={linkClass}>
              <Icon size={18} /> {t(label)}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface px-6 py-3">
          <p className="font-display text-lg font-bold">{t(`${area}.title`)}</p>
          <div className="flex items-center gap-4">
            <Link to="/" className="text-sm font-semibold text-brand hover:underline">{t("dashboard.backToStore")}</Link>
            <LanguageSwitcher />
            <ThemeToggle />
            <span className="hidden text-sm text-muted sm:inline">{user.name}</span>
          </div>
        </header>
        <main className="flex-1 overflow-x-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardTemplate;
