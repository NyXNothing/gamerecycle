const toneClasses = {
  default: "bg-surface",
  highlight: "bg-lemon text-night",
};

const StatCard = ({ label, value, hint, tone = "default" }) => {
  return (
    <div className={`rounded-xl border border-line p-4 ${toneClasses[tone]}`}>
      <p className={`text-sm ${tone === "highlight" ? "text-night/75" : "text-ink-soft"}`}>{label}</p>
      <p className="mt-1 font-display text-2xl font-bold tabular-nums">{value}</p>
      {hint && <p className={`mt-1 text-xs ${tone === "highlight" ? "text-night/75" : "text-ink-soft"}`}>{hint}</p>}
    </div>
  );
};

export default StatCard;
