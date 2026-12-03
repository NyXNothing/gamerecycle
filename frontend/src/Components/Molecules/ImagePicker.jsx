import { useEffect, useMemo } from "react";
import { ImagePlus, X } from "lucide-react";
import { assetUrl } from "@/Services/api";
import { useLanguage } from "@/Contexts/LanguageContext";
import { useToast } from "@/Contexts/ToastContext";
import { MAX_PHOTO_BYTES, MAX_PHOTO_MB } from "@/Utils/limits";

// Pemilih foto.
//   files    = foto baru yang dipilih (File)        onChange(files)
//   existing = foto yang sudah tersimpan (URL)      onExistingChange(urls) -> jika diberikan, foto lama bisa dibuang satu per satu
// Banyak foto (max > 1): memilih foto MENAMBAH ke daftar sampai batas `max` (foto lama + baru).
// Satu foto (max = 1, mis. cover game): foto baru MENGGANTIKAN yang lama.
const ImagePicker = ({ files, onChange, existing = [], onExistingChange, max = 4 }) => {
  const { t } = useLanguage();
  const toast = useToast();
  const single = max === 1;

  const previews = useMemo(() => files.map((file) => URL.createObjectURL(file)), [files]);
  useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews]);

  const savedPhotos = single && files.length > 0 ? [] : existing; // mode satu foto: foto baru menutupi yang lama
  const used = savedPhotos.length + files.length;

  const handleSelect = (event) => {
    const picked = Array.from(event.target.files);
    event.target.value = ""; // supaya file yang sama bisa dipilih lagi

    // Foto yang terlalu besar ditolak sekarang juga, tidak menunggu server.
    const valid = picked.filter((file) => {
      if (file.size <= MAX_PHOTO_BYTES) return true;
      toast.error(t("photo.tooLarge", { name: file.name, mb: MAX_PHOTO_MB }));
      return false;
    });
    if (valid.length === 0) return;

    if (single) return onChange([valid[0]]);

    const room = max - used;
    if (valid.length > room) toast.info(t("photo.limit", { max }));
    onChange([...files, ...valid.slice(0, room)]);
  };

  const removeButton = "absolute right-1 top-1 grid h-6 w-6 cursor-pointer place-items-center rounded-full bg-night/80 text-white hover:bg-night";

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {savedPhotos.map((url) => (
          <div key={url} className="relative aspect-square overflow-hidden rounded-lg border border-line bg-paper">
            <img src={assetUrl(url)} alt="" className="h-full w-full object-cover" />
            {onExistingChange && (
              <button type="button" aria-label={t("common.remove")} onClick={() => onExistingChange(existing.filter((item) => item !== url))} className={removeButton}>
                <X size={14} />
              </button>
            )}
          </div>
        ))}

        {previews.map((url, index) => (
          <div key={url} className="relative aspect-square overflow-hidden rounded-lg border border-line bg-paper">
            <img src={url} alt="" className="h-full w-full object-cover" />
            <button type="button" aria-label={t("common.remove")} onClick={() => onChange(files.filter((_, i) => i !== index))} className={removeButton}>
              <X size={14} />
            </button>
          </div>
        ))}

        {(single || used < max) && (
          <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-line text-center text-xs font-medium text-muted hover:border-ink hover:text-ink">
            <ImagePlus size={24} />
            {single && used > 0 ? t("photo.replace") : t("photo.add")}
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple={!single} onChange={handleSelect} className="sr-only" />
          </label>
        )}
      </div>
      <p className="mt-2 text-xs text-muted">
        {single ? t("photo.hintSingle", { mb: MAX_PHOTO_MB }) : t("photo.hint", { max, mb: MAX_PHOTO_MB, used })}
      </p>
    </div>
  );
};

export default ImagePicker;
