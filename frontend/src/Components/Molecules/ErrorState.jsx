import { TriangleAlert } from "lucide-react";
import Button from "@/Components/Atoms/Button";
import { useLanguage } from "@/Contexts/LanguageContext";

const ErrorState = ({ error, onRetry }) => {
  const { t, errorMessage } = useLanguage();

  return (
    <div className="flex flex-col items-center rounded-xl border border-coral/30 bg-coral/5 px-6 py-10 text-center">
      <TriangleAlert size={32} className="mb-2 text-coral" />
      <p className="font-semibold">{errorMessage(error)}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
          {t("common.retry")}
        </Button>
      )}
    </div>
  );
};

export default ErrorState;
