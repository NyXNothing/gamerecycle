const sizeClasses = {
  h1: "text-3xl sm:text-4xl",
  h2: "text-2xl",
  h3: "text-lg",
};

const Heading = ({ as: Tag = "h2", children, className = "" }) => {
  return <Tag className={`font-display font-bold tracking-tight ${sizeClasses[Tag]} ${className}`}>{children}</Tag>;
};

export default Heading;
