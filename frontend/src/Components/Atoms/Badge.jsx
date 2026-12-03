const toneClasses = {
  neutral: "bg-ink/8 text-ink-soft",
  brand: "bg-lemon/35 text-ink",
  lemon: "bg-lemon text-night",
  success: "bg-mint/15 text-mint",
  danger: "bg-coral/15 text-coral",
};

const Badge = ({ children, tone = "neutral", className = "" }) => {
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold ${toneClasses[tone]} ${className}`}>
      {children}
    </span>
  );
};

export default Badge;
