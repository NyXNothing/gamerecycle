import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import Badge from "@/Components/Atoms/Badge";
import GameCover from "@/Components/Molecules/GameCover";
import PriceTag from "@/Components/Molecules/PriceTag";
import RatingBadge from "@/Components/Molecules/RatingBadge";
import { useLanguage } from "@/Contexts/LanguageContext";
import { useWishlist } from "@/Contexts/WishlistContext";

const GameCard = ({ game }) => {
  const { t } = useLanguage();
  const { isWishlisted, toggle } = useWishlist();
  const saved = isWishlisted(game.id);

  return (
    <article className="relative">
      <button
        type="button"
        onClick={() => toggle(game.id)}
        aria-pressed={saved}
        aria-label={t(saved ? "wishlist.remove" : "wishlist.add")}
        className="absolute right-1 top-1 z-10 grid h-8 w-8 cursor-pointer place-items-center rounded-full bg-surface/90 shadow hover:bg-surface"
      >
        <Heart size={16} className={saved ? "fill-coral text-coral" : "text-ink"} />
      </button>

      <Link to={`/games/${game.id}`} className="group block">
        <GameCover name={game.name} genre={game.primary_genre} coverUrl={game.cover_url} />

        <div className="mt-3 space-y-1.5">
          <h3 className="line-clamp-2 font-display font-semibold leading-snug group-hover:underline">{game.name}</h3>
          <div className="flex items-center gap-2 text-xs text-muted">
            <RatingBadge rating={game.rating} />
            <span>{game.primary_genre} · {game.release_year}</span>
          </div>

          {game.offer_count > 0 ? (
            <p className="text-sm">
              <span className="text-xs text-muted">{t("game.from")} </span>
              <PriceTag amount={game.lowest_price} size="sm" />
              <span className="ml-1 text-xs text-muted">· {t("game.offers", { count: game.offer_count })}</span>
            </p>
          ) : (
            <p className="text-xs text-muted">{t("game.noOffers")}</p>
          )}

          {game.reasons && (
            <div className="flex flex-wrap gap-1">
              {game.reasons.slice(0, 2).map((reason) => (
                <Badge key={reason} tone="brand">{t(`reason.${reason}`)}</Badge>
              ))}
            </div>
          )}
        </div>
      </Link>
    </article>
  );
};

export default GameCard;
