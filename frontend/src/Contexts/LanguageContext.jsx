import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import translations from "@/Data/translations";

const LANGUAGE_KEY = "gamerecycle_lang";
const LanguageContext = createContext(null);

export const LanguageProvider = ({ children }) => {
  const [lang, setLang] = useState(() => localStorage.getItem(LANGUAGE_KEY) ?? "id");

  useEffect(() => {
    localStorage.setItem(LANGUAGE_KEY, lang);
    document.documentElement.lang = lang;
  }, [lang]);

  // t("nav.games") -> "Game" / "Games". Variabel: t("cart.items", { count: 3 }) untuk teks "{count} item".
  const t = useCallback(
    (key, vars = {}) => {
      const text = translations[lang][key] ?? translations.en[key] ?? key;
      return text.replace(/\{(\w+)\}/g, (match, name) => vars[name] ?? match);
    },
    [lang]
  );

  // Pesan error dari API diterjemahkan lewat kode error-nya (error.CODE).
  const errorMessage = useCallback(
    (error) => {
      const key = `error.${error?.code}`;
      return translations[lang][key] ? t(key, { seconds: error.details?.retry_after }) : error?.message;
    },
    [lang, t]
  );

  const value = useMemo(() => ({ lang, setLang, t, errorMessage }), [lang, t, errorMessage]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useLanguage = () => useContext(LanguageContext);
