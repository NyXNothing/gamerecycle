import { useLanguage } from "@/Contexts/LanguageContext";

const LanguageSwitcher = () => {
  const { lang, setLang } = useLanguage();

  return (
    <div className="inline-flex rounded-lg border border-line bg-surface p-0.5 text-xs font-bold" role="group" aria-label="Language">
      {["id", "en"].map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => setLang(code)}
          aria-pressed={lang === code}
          className={`cursor-pointer rounded-md px-2 py-1 transition ${lang === code ? "bg-night text-white dark:bg-lemon dark:text-night" : "text-muted hover:text-ink"}`}
        >
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  );
};

export default LanguageSwitcher;
