import { ChevronLeft, ChevronRight } from "lucide-react";
import Button from "@/Components/Atoms/Button";
import { useLanguage } from "@/Contexts/LanguageContext";

const Pagination = ({ page, totalPages, onChange }) => {
  const { t } = useLanguage();
  if (totalPages <= 1) return null;

  return (
    <nav className="mt-8 flex items-center justify-center gap-4" aria-label="Pagination">
      <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        <ChevronLeft size={16} /> {t("common.prev")}
      </Button>
      <span className="text-sm text-muted">{t("common.pageOf", { page, total: totalPages })}</span>
      <Button variant="secondary" size="sm" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        {t("common.next")} <ChevronRight size={16} />
      </Button>
    </nav>
  );
};

export default Pagination;
