import { Link } from "react-router-dom";
import { Mail, MapPin } from "lucide-react";
import BrandLogo from "@/Components/Molecules/BrandLogo";
import { useLanguage } from "@/Contexts/LanguageContext";

const Footer = () => {
  const { t } = useLanguage();

  return (
    <footer className="mt-16 bg-night text-white/70">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        {/* Kolom 1: Brand & Deskripsi */}
        <div>
          <BrandLogo size={36} className="text-lg" />
          <p className="mt-2 max-w-xs text-sm">{t("footer.tagline")}</p>
        </div>

        {/* Kolom 2: Jelajahi */}
        <div className="space-y-1.5 text-sm">
          <p className="mb-2 font-semibold text-white">Jelajahi</p>
          <Link to="/games" className="block hover:text-white">{t("nav.games")}</Link>
          <Link to="/market" className="block hover:text-white">{t("nav.market")}</Link>
          <Link to="/accessories" className="block hover:text-white">{t("nav.accessories")}</Link>
          <Link to="/sell/open" className="block hover:text-white">{t("nav.openStore")}</Link>
        </div>

        {/* Kolom 3: Informasi & Kebijakan (Penting untuk Review Midtrans) */}
        <div className="space-y-1.5 text-sm">
          <p className="mb-2 font-semibold text-white">Informasi & Kebijakan</p>
          <Link to="/info" className="block hover:text-white">Tentang GameRecycle</Link>
          <Link to="/info" className="block hover:text-white">Syarat & Ketentuan</Link>
          <Link to="/info" className="block hover:text-white">Kebijakan Pengembalian Dana</Link>
        </div>

        {/* Kolom 4: Kontak Pengelola & Atribusi */}
        <div className="space-y-2 text-sm">
          <p className="mb-2 font-semibold text-white">Hubungi Pengelola</p>
          <a
            href="mailto:irghy230@gmail.com"
            className="flex items-center gap-2 hover:text-white"
          >
            <Mail size={15} className="shrink-0 text-brand" />
            <span>irghy230@gmail.com</span>
          </a>
          <p className="flex items-center gap-2 text-xs">
            <MapPin size={15} className="shrink-0 text-mint" />
            <span>Semarang, Jawa Tengah, Indonesia</span>
          </p>
          <p className="pt-2 text-xs">{t("footer.fee")}</p>
          <p className="text-xs">
            {t("footer.dataFrom")}{" "}
            <a href="https://rawg.io" target="_blank" rel="noreferrer" className="font-semibold text-white underline hover:text-lemon">RAWG</a>
          </p>
        </div>
      </div>

      <p className="border-t border-white/10 py-4 text-center text-xs">
        © {new Date().getFullYear()} GameRecycle. {t("footer.rights")}
      </p>
    </footer>
  );
};

export default Footer;
