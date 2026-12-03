import { formatRupiah } from "@/Utils/format";

const sizeClasses = { sm: "text-base", md: "text-lg", lg: "text-3xl" };

const PriceTag = ({ amount, size = "md", className = "" }) => {
  return <span className={`font-display font-bold ${sizeClasses[size]} ${className}`}>{formatRupiah(amount)}</span>;
};

export default PriceTag;
