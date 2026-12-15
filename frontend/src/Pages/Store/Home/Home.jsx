import { Link } from "react-router-dom";
import { ArrowRight, Disc, Gamepad2, Headphones } from "lucide-react";
import Button from "@/Components/Atoms/Button";
import Heading from "@/Components/Atoms/Heading";
import GameCover from "@/Components/Molecules/GameCover";
import PageLoader from "@/Components/Molecules/PageLoader";
import ListingCard from "@/Components/Organisms/ListingCard";
import RecommendationRow from "@/Components/Organisms/RecommendationRow";
import { useAuth } from "@/Contexts/AuthContext";
import { useLanguage } from "@/Contexts/LanguageContext";
import useFetch from "@/Hooks/useFetch";
import { getForYou, getGames, getListings } from "@/Services/catalogService";

const TILTS = ["-6deg", "3deg", "-2deg", "7deg"];

// Deretan kaset di hero: game dengan rating tertinggi.
const HeroShelf = () => {
  const { data } = useFetch(() => getGames({ sort: "rating", limit: 4 }), []);
  if (!data) return <div className="h-64" />;

  return (
    <div className="flex items-end justify-center gap-3 sm:gap-5">
      {data.items.map((game, index) => (
        <Link
          key={game.id}
          to={`/games/${game.id}`}
          className="cartridge-insert w-1/4 max-w-40"
          style={{ "--tilt": TILTS[index], animationDelay: `${index * 110}ms`, marginBottom: index % 2 ? "1.5rem" : 0 }}
        >
          <GameCover name={game.name} genre={game.primary_genre} coverUrl={game.cover_url} />
        </Link>
      ))}
    </div>
  );
};

// Komponen reusable untuk baris kategori di Home (Game, Console, Aksesoris)
const CategoryListingSection = ({ title, subtitle, icon: Icon, to, state, emptyText }) => {
  const { t } = useLanguage();
  const items = state.data?.items ?? [];

  return (
    <section>
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            {Icon && <Icon size={22} className="text-brand" />}
            <Heading as="h2">{title}</Heading>
          </div>
          {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
        </div>
        <Link to={to} className="flex shrink-0 items-center gap-1 text-sm font-semibold text-brand hover:underline">
          {t("common.seeAll")} <ArrowRight size={16} />
        </Link>
      </div>

      {state.loading ? (
        <PageLoader />
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-line bg-surface px-4 py-8 text-center text-sm text-muted">
          {emptyText}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {items.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      )}
    </section>
  );
};

const Home = () => {
  const { t } = useLanguage();
  const { user } = useAuth();

  // Diambil ulang saat user login/logout agar rekomendasi mengikuti akun.
  const forYou = useFetch(getForYou, [user?.id]);
  const latest = useFetch(() => getListings({ limit: 8, sort: "newest" }), []);

  // 3 Kategori terpisah sesuai revisi dosen
  const gameListings = useFetch(() => getListings({ item_type: "game", limit: 4, sort: "newest" }), []);
  const consoleListings = useFetch(() => getListings({ item_type: "console", limit: 4, sort: "newest" }), []);
  const accessoryListings = useFetch(() => getListings({ item_type: "accessory", limit: 4, sort: "newest" }), []);

  return (
    <div className="space-y-16">
      {/* 1. Hero Section */}
      <section className="grid items-center gap-10 rounded-2xl bg-night px-6 py-10 text-white sm:px-10 lg:grid-cols-2">
        <div>
          <Heading as="h1" className="max-w-lg">{t("home.title")}</Heading>
          <p className="mt-4 max-w-md text-white/75">{t("home.subtitle")}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button to="/market" variant="accent" size="lg">{t("home.browse")}</Button>
            <Button to="/sell/open" variant="light" size="lg">{t("home.sell")}</Button>
          </div>
        </div>
        <HeroShelf />
      </section>

      {/* 2. Rekomendasi Game ("Untukmu") - Dipertahankan */}
      <RecommendationRow
        title={forYou.data?.personalized ? t("home.forYou") : t("home.popular")}
        subtitle={forYou.data?.personalized ? t("home.forYouSub") : t("home.popularSub")}
        items={forYou.data?.items ?? []}
        loading={forYou.loading}
      />

      {/* 3. Barang Terbaru (Semua Kategori) - Dipertahankan */}
      <section>
        <div className="mb-4 flex items-end justify-between">
          <Heading as="h2">{t("home.latest")}</Heading>
          <Link to="/market" className="flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
            {t("common.seeAll")} <ArrowRight size={16} />
          </Link>
        </div>
        {latest.loading ? (
          <PageLoader />
        ) : (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {latest.data?.items.map((listing) => <ListingCard key={listing.id} listing={listing} />)}
          </div>
        )}
      </section>

      {/* 4. Kategori Game Fisik */}
      <CategoryListingSection
        title="Game Fisik"
        subtitle="Kaset dan cartridge game konsol original siap main"
        icon={Disc}
        to="/market?item_type=game"
        state={gameListings}
        emptyText="Belum ada listing game fisik yang tersedia saat ini."
      />

      {/* 5. Kategori Console */}
      <CategoryListingSection
        title="Console"
        subtitle="Unit konsol PlayStation, Nintendo Switch, dan Xbox bekas berkualitas"
        icon={Gamepad2}
        to="/market?item_type=console"
        state={consoleListings}
        emptyText="Belum ada listing console yang tersedia saat ini."
      />

      {/* 6. Kategori Aksesoris */}
      <CategoryListingSection
        title="Aksesoris Gaming"
        subtitle="Stik controller, headset, dock, dan perlengkapan konsol lainnya"
        icon={Headphones}
        to="/accessories"
        state={accessoryListings}
        emptyText="Belum ada listing aksesoris yang tersedia saat ini."
      />

      {/* 7. Banner Ajakan Buka Toko */}
      <section className="rounded-2xl bg-lemon px-6 py-10 text-night sm:px-10">
        <Heading as="h2">{t("home.sellTitle")}</Heading>
        <p className="mt-2 max-w-xl text-night/80">{t("home.sellText")}</p>
        <Button to="/sell/open" variant="dark" size="lg" className="mt-5">{t("home.sellCta")}</Button>
      </section>
    </div>
  );
};

export default Home;
