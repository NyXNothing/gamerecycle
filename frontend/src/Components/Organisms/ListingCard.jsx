import { Link } from "react-router-dom";
import Badge from "@/Components/Atoms/Badge";
import ListingThumbnail from "@/Components/Molecules/ListingThumbnail";
import PriceTag from "@/Components/Molecules/PriceTag";
import { useLanguage } from "@/Contexts/LanguageContext";
import StatusBadge from "@/Components/Molecules/StatusBadge";

const ListingCard = ({ listing }) => {
  const { t } = useLanguage();

  return (
    <Link to={`/market/${listing.id}`} className="group block overflow-hidden rounded-xl border border-line bg-surface">
      <div className="aspect-square bg-paper">
        <ListingThumbnail listing={listing} />
      </div>
      <div className="space-y-2 p-3">
        <h3 className="line-clamp-2 min-h-[2.6rem] font-display font-semibold leading-snug group-hover:underline">{listing.title}</h3>
        <div className="flex flex-wrap gap-1">
          <Badge tone="brand">{listing.platform_name ?? t("listing.universal")}</Badge>
          {listing.item_type === "accessory" && <Badge>{t(`accessory.type.${listing.accessory_type}`)}</Badge>}
          <StatusBadge status={listing.item_condition} />
        </div>
        <PriceTag amount={listing.price} />
        <p className="truncate text-xs text-muted">{listing.store_name}{listing.store_city && ` · ${listing.store_city}`}</p>
      </div>
    </Link>
  );
};

export default ListingCard;
