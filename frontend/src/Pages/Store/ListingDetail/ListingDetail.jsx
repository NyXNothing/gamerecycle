import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ShoppingCart, Store } from "lucide-react";
import Badge from "@/Components/Atoms/Badge";
import Button from "@/Components/Atoms/Button";
import Heading from "@/Components/Atoms/Heading";
import ErrorState from "@/Components/Molecules/ErrorState";
import PageLoader from "@/Components/Molecules/PageLoader";
import PriceTag from "@/Components/Molecules/PriceTag";
import QuantityStepper from "@/Components/Molecules/QuantityStepper";
import StatusBadge from "@/Components/Molecules/StatusBadge";
import ListingThumbnail from "@/Components/Molecules/ListingThumbnail";
import { useCart } from "@/Contexts/CartContext";
import { useLanguage } from "@/Contexts/LanguageContext";
import useFetch from "@/Hooks/useFetch";
import { assetUrl } from "@/Services/api";
import { getListing } from "@/Services/catalogService";

const ListingDetail = () => {
  const { id } = useParams();
  const { t } = useLanguage();
  const { addItem } = useCart();
  const navigate = useNavigate();

  const { data, loading, error, reload } = useFetch(() => getListing(id), [id]);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);

  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const { listing } = data;
  const photos = listing.images;

  const handleBuyNow = async () => {
    if (await addItem(listing.id, quantity)) navigate("/cart");
  };

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <div>
        <div className="aspect-square overflow-hidden rounded-xl border border-line bg-surface">
          {photos.length > 0 ? (
            <img src={assetUrl(photos[photoIndex])} alt={listing.title} className="h-full w-full object-contain" />
          ) : (
            <ListingThumbnail listing={listing} />
          )}
        </div>
        {photos.length > 1 && (
          <div className="mt-3 flex gap-2">
            {photos.map((photo, index) => (
              <button
                key={photo}
                type="button"
                onClick={() => setPhotoIndex(index)}
                aria-label={`${index + 1}`}
                className={`h-16 w-16 cursor-pointer overflow-hidden rounded-lg border-2 ${index === photoIndex ? "border-brand" : "border-line"}`}
              >
                <img src={assetUrl(photo)} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-5">
        <div className="flex flex-wrap gap-2">
          <Badge tone="brand">{listing.platform_name ?? t("listing.universal")}</Badge>
          {listing.item_type === "accessory" && <Badge>{t(`accessory.type.${listing.accessory_type}`)}</Badge>}
          <StatusBadge status={listing.item_condition} />
          <Badge>{t(`listing.type.${listing.item_type}`)}</Badge>
        </div>

        <Heading as="h1">{listing.title}</Heading>
        <PriceTag amount={listing.price} size="lg" />
        <p className="text-sm text-muted">{t("listing.stockLeft", { count: listing.stock })}</p>

        <p className="whitespace-pre-line text-ink-soft">{listing.description}</p>

        {listing.game_id && (
          <Link to={`/games/${listing.game_id}`} className="block text-sm font-semibold text-brand hover:underline">
            {t("listing.aboutGame", { name: listing.game_name })}
          </Link>
        )}

        <Link to={`/stores/${listing.store_id}`} className="flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 hover:border-ink">
          <Store size={18} className="text-brand" />
          <span className="font-semibold">{listing.store_name}</span>
          {listing.store_city && <span className="text-sm text-muted">· {listing.store_city}</span>}
        </Link>

        <div className="flex flex-wrap items-center gap-3">
          <QuantityStepper value={quantity} max={listing.stock} onChange={setQuantity} />
          <Button onClick={() => addItem(listing.id, quantity)}>
            <ShoppingCart size={18} /> {t("cart.add")}
          </Button>
          <Button variant="accent" onClick={handleBuyNow}>{t("listing.buyNow")}</Button>
        </div>
      </div>
    </div>
  );
};

export default ListingDetail;
