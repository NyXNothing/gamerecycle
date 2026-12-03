import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const THEME_KEY = "gamerecycle_theme";
const ThemeContext = createContext(null);

// Pertama kali dibuka mengikuti pengaturan perangkat; setelah pengguna memilih, pilihannya diingat.
const initialTheme = () => localStorage.getItem(THEME_KEY) ?? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(initialTheme);

  // class "dark" di <html> yang mengaktifkan warna gelap (lihat App.css)
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const toggleTheme = useCallback(() => {
    const next = theme === "dark" ? "light" : "dark";
    localStorage.setItem(THEME_KEY, next);
    setTheme(next);
  }, [theme]);

  const value = useMemo(() => ({ theme, isDark: theme === "dark", toggleTheme }), [theme, toggleTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useTheme = () => useContext(ThemeContext);
