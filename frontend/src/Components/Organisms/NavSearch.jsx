import { useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import SearchBar from "@/Components/Molecules/SearchBar";
import { useLanguage } from "@/Contexts/LanguageContext";

// Halaman yang sudah punya pencarian sendiri (?search=...). Di halaman ini kolom di menu atas
// ikut membaca dan mengubah URL, jadi selalu sinkron dengan kolom pencarian halaman, tombol Back, dan link yang dibagikan.
const SEARCH_PAGES = {
  "/games": "nav.search",
  "/market": "nav.searchMarket",
  "/accessories": "nav.searchAccessories",
};

const NavSearch = () => {
  const { t } = useLanguage();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [draft, setDraft] = useState(""); // dipakai di halaman lain (beranda, detail, dst.)

  const onSearchPage = pathname in SEARCH_PAGES;
  const value = onSearchPage ? (params.get("search") ?? "") : draft;

  const handleChange = (text) => {
    if (!onSearchPage) return setDraft(text);

    const next = new URLSearchParams(params);
    if (text) next.set("search", text);
    else next.delete("search"); // tombol X benar-benar menghapus pencarian aktif
    next.delete("page"); // kata kunci baru -> mulai dari halaman 1
    setParams(next, { replace: true });
  };

  // Dari halaman lain, Enter membawa pencarian ke katalog game. Pencarian kosong/spasi diabaikan.
  const handleSubmit = (event) => {
    event.preventDefault();
    const term = value.trim();
    if (onSearchPage || !term) return;

    setDraft("");
    navigate(`/games?search=${encodeURIComponent(term)}`);
  };

  return (
    <form onSubmit={handleSubmit} role="search" className="min-w-40 flex-1 sm:max-w-md">
      <SearchBar value={value} onChange={handleChange} placeholder={t(SEARCH_PAGES[pathname] ?? "nav.search")} />
    </form>
  );
};

export default NavSearch;
