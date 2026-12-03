import { Minus, Plus } from "lucide-react";

const QuantityStepper = ({ value, onChange, min = 1, max = 99 }) => {
  const buttonClass =
    "grid h-8 w-8 cursor-pointer place-items-center rounded-md border border-line bg-surface hover:border-ink disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="inline-flex items-center gap-2">
      <button type="button" className={buttonClass} disabled={value <= min} onClick={() => onChange(value - 1)} aria-label="-">
        <Minus size={14} />
      </button>
      <span className="w-6 text-center font-semibold tabular-nums">{value}</span>
      <button type="button" className={buttonClass} disabled={value >= max} onClick={() => onChange(value + 1)} aria-label="+">
        <Plus size={14} />
      </button>
    </div>
  );
};

export default QuantityStepper;
