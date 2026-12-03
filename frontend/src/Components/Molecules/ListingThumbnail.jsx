import { Gamepad2 } from "lucide-react";
import GameCover from "@/Components/Molecules/GameCover";
import { ACCESSORY_ICONS } from "@/Data/accessoryTypes";
import { assetUrl } from "@/Services/api";

// Foto produk dari penjual. Jika tidak ada foto: cover kaset (game), ikon jenis aksesoris,
// foto jenis konsol dari Admin, atau ikon konsol.
const ListingThumbnail = ({ listing }) => {
  if (listing.images?.length > 0) {
    return <img src={assetUrl(listing.images[0])} alt={listing.title} loading="lazy" className="h-full w-full object-cover" />;
  }
  if (listing.item_type === "game") {
    return (
      <div className="grid h-full place-items-center p-5">
        <div className="w-3/5">
          <GameCover name={listing.game_name} genre={listing.game_genre} />
        </div>
      </div>
    );
  }
  if (listing.item_type === "accessory") {
    const Icon = ACCESSORY_ICONS[listing.accessory_type] ?? ACCESSORY_ICONS.other;
    return (
      <div className="grid h-full place-items-center bg-night text-lemon">
        <Icon size={56} />
      </div>
    );
  }
  if (listing.platform_image_url) {
    return <img src={assetUrl(listing.platform_image_url)} alt={listing.platform_name} loading="lazy" className="h-full w-full bg-surface object-contain p-4" />;
  }
  return (
    <div className="grid h-full place-items-center bg-night text-lemon">
      <Gamepad2 size={56} />
    </div>
  );
};

export default ListingThumbnail;
