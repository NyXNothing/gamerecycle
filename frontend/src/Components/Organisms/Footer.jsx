import { Link } from "react-router-dom";
import BrandLogo from "@/Components/Molecules/BrandLogo";
import { useLanguage } from "@/Contexts/LanguageContext";

const Footer = () => {
  const { t } = useLanguage();

  return (
    <footer className="mt-16 bg-night text-white/70">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 sm:grid-cols-3">
        <div>
          <BrandLogo size={36} className="text-lg" />
          <p className="mt-2 max-w-xs text-sm">{t("footer.tagline")}</p>
        </div>
        <div className="space-y-1 text-sm">
          <Link to="/games" className="block hover:text-white">{t("nav.games")}</Link>
          <Link to="/market" className="block hover:text-white">{t("nav.market")}</Link>
          <Link to="/accessories" className="block hover:text-white">{t("nav.accessories")}</Link>
          <Link to="/sell/open" className="block hover:text-white">{t("nav.openStore")}</Link>
        </div>
        <div className="space-y-2 text-sm">
          <p>{t("footer.fee")}</p>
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
