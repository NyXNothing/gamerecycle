import { Heart } from "lucide-react";
import Button from "@/Components/Atoms/Button";
import Heading from "@/Components/Atoms/Heading";
import EmptyState from "@/Components/Molecules/EmptyState";
import ErrorState from "@/Components/Molecules/ErrorState";
import PageLoader from "@/Components/Molecules/PageLoader";
import GameCard from "@/Components/Organisms/GameCard";
import { useLanguage } from "@/Contexts/LanguageContext";
import { useWishlist } from "@/Contexts/WishlistContext";
import useFetch from "@/Hooks/useFetch";
import { getWishlist } from "@/Services/shopService";

const Wishlist = () => {
  const { t } = useLanguage();
  const { isWishlisted } = useWishlist();
  const { data, loading, error, reload } = useFetch(getWishlist, []);

  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  // Game yang baru dihapus (klik hati) langsung hilang dari daftar tanpa perlu memuat ulang.
  const games = data.items.filter((game) => isWishlisted(game.id));

  return (
    <div className="space-y-6">
      <Heading as="h1">{t("wishlist.title")}</Heading>

      {games.length === 0 ? (
        <EmptyState
          icon={Heart}
          title={t("wishlist.emptyTitle")}
          text={t("wishlist.emptyText")}
          action={<Button to="/games">{t("home.browse")}</Button>}
        />
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {games.map((game) => <GameCard key={game.id} game={game} />)}
        </div>
      )}
    </div>
  );
};

export default Wishlist;
