import { Link, useParams } from "react-router-dom";
import { Heart, ShoppingCart, Store } from "lucide-react";
import Badge from "@/Components/Atoms/Badge";
import Button from "@/Components/Atoms/Button";
import Card from "@/Components/Atoms/Card";
import Heading from "@/Components/Atoms/Heading";
import EmptyState from "@/Components/Molecules/EmptyState";
import ErrorState from "@/Components/Molecules/ErrorState";
import GameCover from "@/Components/Molecules/GameCover";
import PageLoader from "@/Components/Molecules/PageLoader";
import PriceTag from "@/Components/Molecules/PriceTag";
import RatingBadge from "@/Components/Molecules/RatingBadge";
import StatusBadge from "@/Components/Molecules/StatusBadge";
import RecommendationRow from "@/Components/Organisms/RecommendationRow";
import { useAuth } from "@/Contexts/AuthContext";
import { useCart } from "@/Contexts/CartContext";
import { useLanguage } from "@/Contexts/LanguageContext";
import { useWishlist } from "@/Contexts/WishlistContext";
import useFetch from "@/Hooks/useFetch";
import { getGame, getSimilarGames } from "@/Services/catalogService";
import { formatRupiah } from "@/Utils/format";

const Fact = ({ label, value }) =>
  value ? (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  ) : null;

const OfferRow = ({ offer }) => {
  const { t } = useLanguage();
  const { addItem } = useCart();

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <Link to={`/market/${offer.id}`} className="font-semibold hover:underline">{offer.title}</Link>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
          <Badge tone="brand">{offer.platform_name}</Badge>
          <StatusBadge status={offer.item_condition} />
          <Link to={`/stores/${offer.store_id}`} className="flex items-center gap-1 hover:underline">
            <Store size={12} /> {offer.store_name}
          </Link>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <PriceTag amount={offer.price} />
        <Button size="sm" onClick={() => addItem(offer.id)}>
          <ShoppingCart size={16} /> {t("cart.add")}
        </Button>
      </div>
    </li>
  );
};

const GameDetail = () => {
  const { id } = useParams();
  const { t, lang } = useLanguage();
  const { user } = useAuth();
  const { isWishlisted, toggle } = useWishlist();

  const detail = useFetch(() => getGame(id), [id, user?.id]);
  const similar = useFetch(() => getSimilarGames(id), [id, user?.id]);

  if (detail.loading && !detail.data) return <PageLoader />;
  if (detail.error) return <ErrorState error={detail.error} onRetry={detail.reload} />;

  const { game, offers } = detail.data;
  const saved = isWishlisted(game.id);
  const platforms = ["pc", "console", "mobile"].filter((name) => game[`on_${name}`]).map((name) => t(`platform.${name}`));
  const numberFormat = new Intl.NumberFormat(lang === "id" ? "id-ID" : "en-US");

  return (
    <div className="space-y-12">
      <div className="grid gap-8 md:grid-cols-[16rem_1fr]">
        <div className="mx-auto w-56 md:w-full">
          <GameCover name={game.name} genre={game.primary_genre} coverUrl={game.cover_url} size="lg" />
        </div>

        <div className="space-y-5">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Badge tone="brand">{game.primary_genre}</Badge>
              {game.esrb_rating && <Badge>{game.esrb_rating}</Badge>}
              {game.game_type && <Badge>{game.game_type}</Badge>}
            </div>
            <Heading as="h1">{game.name}</Heading>
            <div className="mt-2 flex items-center gap-3 text-sm text-muted">
              <RatingBadge rating={game.rating} count={numberFormat.format(game.ratings_count)} />
              {game.metacritic && <span>Metacritic <b className="text-ink">{game.metacritic}</b></span>}
            </div>
          </div>

          {game.description && <p className="max-w-2xl text-ink-soft">{game.description}</p>}

          <dl className="grid max-w-xl grid-cols-2 gap-4 sm:grid-cols-3">
            <Fact label={t("game.released")} value={game.release_year} />
            <Fact label={t("game.platforms")} value={platforms.join(", ")} />
            <Fact label={t("game.playtime")} value={game.playtime > 0 ? t("game.hours", { count: game.playtime }) : null} />
            <Fact label={t("game.refPrice")} value={formatRupiah(game.reference_price)} />
          </dl>

          <Button variant={saved ? "secondary" : "primary"} onClick={() => toggle(game.id)} aria-pressed={saved}>
            <Heart size={18} className={saved ? "fill-coral text-coral" : ""} />
            {t(saved ? "wishlist.saved" : "wishlist.add")}
          </Button>
        </div>
      </div>

      <section>
        <Heading as="h2" className="mb-4">{t("game.sellersTitle")}</Heading>
        {offers.length === 0 ? (
          <EmptyState
            title={t("game.noOffers")}
            text={t("game.noOffersText")}
            action={<Button to="/sell/open" variant="accent">{t("home.sellCta")}</Button>}
          />
        ) : (
          <Card>
            <ul className="divide-y divide-line">
              {offers.map((offer) => <OfferRow key={offer.id} offer={offer} />)}
            </ul>
          </Card>
        )}
      </section>

      <RecommendationRow
        title={t("game.similar")}
        subtitle={similar.data?.personalized && user ? t("game.similarPersonal") : t("game.similarSub")}
        items={similar.data?.items ?? []}
        loading={similar.loading}
      />
    </div>
  );
};

export default GameDetail;
