import { useState } from "react";
import { assetUrl } from "@/Services/api";
import { genreColors, labelPattern, thumbnailUrl } from "@/Utils/cover";

// Cover game berbentuk kaset. Jika game tidak punya gambar (seperti di dataset),
// label kaset dibuat dari warna genre + judul game.
const GameCover = ({ name, genre, coverUrl, size = "md", className = "" }) => {
  const [from, to] = genreColors(genre);

  // Gambar dicoba bertahap: versi kecil -> versi asli -> cover buatan. Jadi gambar rusak tidak pernah tampil kosong.
  const [failure, setFailure] = useState({ url: null, count: 0 });
  const attempts = failure.url === coverUrl ? failure.count : 0;
  const imageSrc = attempts === 0 ? thumbnailUrl(assetUrl(coverUrl)) : attempts === 1 ? assetUrl(coverUrl) : null;

  return (
    <div
      className={`relative aspect-[3/4] w-full bg-[#26262b] ${className}`}
      style={{ clipPath: "polygon(0 0, 100% 0, 100% 93%, 93% 100%, 7% 100%, 0 93%)" }}
    >
      {/* alur genggam di bagian atas kaset */}
      <div className="absolute inset-x-[12%] top-[3.5%] flex flex-col gap-[3px]" aria-hidden="true">
        <span className="h-[2px] rounded bg-white/15" />
        <span className="h-[2px] rounded bg-white/15" />
        <span className="h-[2px] rounded bg-white/15" />
      </div>

      <div
        className="absolute inset-x-[7%] top-[14%] bottom-[9%] overflow-hidden rounded-md"
        style={{ background: imageSrc ? "#000" : `linear-gradient(160deg, ${from}, ${to})` }}
      >
        {imageSrc ? (
          <img
            src={imageSrc}
            alt={name}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setFailure({ url: coverUrl, count: attempts + 1 })}
            className="h-full w-full object-cover"
          />
        ) : (
          <>
            <div className="absolute inset-0" style={{ backgroundImage: labelPattern(name) }} aria-hidden="true" />
            <div className="relative flex h-full flex-col justify-between p-3 text-white">
              <span className="self-start rounded bg-black/30 px-1.5 py-0.5 font-display text-[10px] font-semibold">{genre}</span>
              <span
                className={`line-clamp-4 font-display font-bold leading-tight [text-wrap:balance] drop-shadow ${
                  size === "lg" ? "text-xl" : "text-sm"
                }`}
              >
                {name}
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default GameCover;
