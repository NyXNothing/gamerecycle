import { Moon, Sun } from "lucide-react";
import { useLanguage } from "@/Contexts/LanguageContext";
import { useTheme } from "@/Contexts/ThemeContext";

// Tombol mode gelap/terang. Warna ikon mengikuti warna teks induknya (putih di navbar, hitam di header panel).
const ThemeToggle = () => {
  const { t } = useLanguage();
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-pressed={isDark}
      aria-label={t(isDark ? "theme.light" : "theme.dark")}
      title={t(isDark ? "theme.light" : "theme.dark")}
      className="grid h-9 w-9 cursor-pointer place-items-center rounded-lg text-current opacity-80 hover:bg-current/10 hover:opacity-100"
    >
      {isDark ? <Sun size={20} /> : <Moon size={20} />}
    </button>
  );
};

export default ThemeToggle;
