import { Star } from "lucide-react";

const RatingBadge = ({ rating, count }) => {
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-lemon px-1.5 py-0.5 text-xs font-bold text-night">
      <Star size={12} fill="currentColor" />
      {Number(rating).toFixed(1)}
      {count !== undefined && <span className="font-medium text-night/70">({count})</span>}
    </span>
  );
};

export default RatingBadge;
