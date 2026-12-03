const Card = ({ children, className = "" }) => {
  return <div className={`w-full rounded-xl border border-line bg-surface p-5 sm:p-6 ${className}`}>{children}</div>;
};

export default Card;
