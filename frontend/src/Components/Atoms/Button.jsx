import { Link } from "react-router-dom";

const variantClasses = {
  primary: "bg-brand hover:bg-brand-dark text-on-brand",
  accent: "bg-lemon hover:brightness-95 text-night",
  light: "bg-white hover:bg-white/90 text-night", // untuk di atas latar gelap permanen (hero)
  dark: "bg-night hover:bg-night/85 text-white", // untuk di atas latar kuning (banner)
  secondary: "bg-surface border border-line hover:border-ink text-ink",
  ghost: "hover:bg-ink/5 text-ink",
  danger: "bg-coral hover:brightness-90 text-white dark:text-night",
};

const sizeClasses = {
  sm: "px-3 py-1.5 text-sm",
  md: "px-4 py-2",
  lg: "px-6 py-3 text-lg",
};

// Jika diberi prop `to`, tombol tampil sama tetapi menjadi link ke halaman lain.
const Button = ({ children, to, type = "button", variant = "primary", size = "md", className = "", ...props }) => {
  const classes = `inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${variantClasses[variant]} ${sizeClasses[size]} ${className}`;

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <button type={type} className={classes} {...props}>
      {children}
    </button>
  );
};

export default Button;
