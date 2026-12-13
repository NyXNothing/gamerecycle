import { Link, Outlet } from "react-router-dom";
import BrandLogo from "@/Components/Molecules/BrandLogo";
import GameCover from "@/Components/Molecules/GameCover";
import LanguageSwitcher from "@/Components/Molecules/LanguageSwitcher";
import ThemeToggle from "@/Components/Molecules/ThemeToggle";
import { useLanguage } from "@/Contexts/LanguageContext";
import useFetch from "@/Hooks/useFetch";
import { getGames } from "@/Services/catalogService";

// Game yang dipajang di panel kiri. Cover diambil dari katalog; jika belum ada, dipakai cover kaset buatan.
const SHOWCASE = [
  { title: "Marvel's Spider-Man", genre: "Action", tilt: "-7deg" },
  { title: "Cyberpunk 2077", genre: "RPG", tilt: "2deg" },
  { title: "Death Stranding", genre: "Action", tilt: "8deg" },
];

const findShowcaseGame = async (title) => {
  try {
    const { items } = await getGames({ search: title, limit: 5 });
    return items.find((game) => game.name.toLowerCase() === title.toLowerCase()) ?? items[0] ?? null;
  } catch {
    return null; // hiasan saja: kegagalan tidak boleh mengganggu halaman login
  }
};

const AuthTemplate = () => {
  const { t } = useLanguage();
  const { data: games } = useFetch(() => Promise.all(SHOWCASE.map((item) => findShowcaseGame(item.title))), []);

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-night p-10 text-white lg:flex">
        <Link to="/" aria-label="GameRecycle" className="text-2xl"><BrandLogo size={52} /></Link>

        <div>
          <div className="mb-10 flex items-end justify-center gap-4">
            {SHOWCASE.map((item, index) => {
              const game = games?.[index];
              return (
                <div key={item.title} className="cartridge-insert w-36" style={{ "--tilt": item.tilt, animationDelay: `${index * 120}ms` }}>
                  <GameCover name={game?.name ?? item.title} genre={game?.primary_genre ?? item.genre} coverUrl={game?.cover_url} />
                </div>
              );
            })}
          </div>
          <p className="max-w-md font-display text-3xl font-bold leading-tight">{t("auth.tagline")}</p>
        </div>

        <p className="text-sm text-white/60">{t("footer.fee")}</p>
      </aside>

      <main className="flex flex-col items-center justify-between px-4 py-10">
        <div className="mb-6 flex w-full items-center justify-between">
          <Link to="/" aria-label="GameRecycle" className="text-xl lg:invisible"><BrandLogo size={36} dark /></Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <LanguageSwitcher />
          </div>
        </div>
        <div className="flex w-full max-w-md flex-1 flex-col justify-center pb-8">
          <Outlet />
        </div>
      </main>

    </div>
  );
};

export default AuthTemplate;
