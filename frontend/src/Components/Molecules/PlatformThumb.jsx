import { Monitor } from "lucide-react";
import { assetUrl } from "@/Services/api";

// Foto bentuk konsol. Jika Admin belum mengunggah foto, tampil ikon sebagai pengganti.
const PlatformThumb = ({ platform, size = 56, className = "" }) => {
  return (
    <span
      className={`grid shrink-0 place-items-center overflow-hidden rounded-lg border border-line bg-surface ${className}`}
      style={{ width: size, height: size }}
    >
      {platform.image_url ? (
        <img src={assetUrl(platform.image_url)} alt={platform.name} loading="lazy" className="h-full w-full object-contain p-1" />
      ) : (
        <Monitor size={size * 0.45} className="text-muted" aria-hidden="true" />
      )}
    </span>
  );
};

export default PlatformThumb;
