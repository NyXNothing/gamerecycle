// Logo GameRecycle: gambar + nama. `dark` = dipakai di latar terang (teks hitam).
const BrandLogo = ({ size = 36, dark = false, showText = true, className = "" }) => {
  return (
    <span className={`inline-flex items-center gap-2 font-display font-bold ${className}`}>
      <img src="/logo-small.png" alt="" width={size} height={size} style={{ width: size, height: size }} />
      {showText && (
        <span className={dark ? "text-ink" : "text-white"}>
          Game<span className={dark ? "text-ink" : "text-lemon"}>Recycle</span>
        </span>
      )}
    </span>
  );
};

export default BrandLogo;
