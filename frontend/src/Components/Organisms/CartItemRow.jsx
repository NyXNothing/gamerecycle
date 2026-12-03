import { Link } from "react-router-dom";
import { Trash2 } from "lucide-react";
import Badge from "@/Components/Atoms/Badge";
import PriceTag from "@/Components/Molecules/PriceTag";
import QuantityStepper from "@/Components/Molecules/QuantityStepper";
import ListingThumbnail from "@/Components/Molecules/ListingThumbnail";
import { useCart } from "@/Contexts/CartContext";
import { useLanguage } from "@/Contexts/LanguageContext";

const CartItemRow = ({ item }) => {
  const { t } = useLanguage();
  const { setQuantity, removeItem } = useCart();
  const tooMany = item.available && item.quantity > item.stock;

  return (
    <li className="flex gap-4 py-4">
      <div className="h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-paper">
        <ListingThumbnail listing={{ ...item, images: item.image ? [item.image] : [], game_name: item.title }} />
      </div>

      <div className="min-w-0 flex-1">
        <Link to={`/market/${item.listing_id}`} className="line-clamp-2 font-display font-semibold hover:underline">
          {item.title}
        </Link>
        <p className="text-xs text-muted">{item.platform_name ?? t("listing.universal")} · {item.store_name}</p>

        <div className="mt-2 flex flex-wrap items-center gap-3">
          <QuantityStepper value={item.quantity} max={Math.max(1, item.stock)} onChange={(value) => setQuantity(item.listing_id, value)} />
          {!item.available && <Badge tone="danger">{t("cart.unavailable")}</Badge>}
          {tooMany && <Badge tone="danger">{t("cart.onlyLeft", { stock: item.stock })}</Badge>}
        </div>
      </div>

      <div className="flex flex-col items-end justify-between">
        <PriceTag amount={item.price * item.quantity} />
        <button
          type="button"
          onClick={() => removeItem(item.listing_id)}
          aria-label={t("common.remove")}
          className="cursor-pointer rounded p-1.5 text-muted hover:bg-coral/10 hover:text-coral"
        >
          <Trash2 size={18} />
        </button>
      </div>
    </li>
  );
};

export default CartItemRow;
