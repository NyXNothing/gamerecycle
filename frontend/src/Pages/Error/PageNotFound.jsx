import Button from "@/Components/Atoms/Button";
import Heading from "@/Components/Atoms/Heading";
import { useLanguage } from "@/Contexts/LanguageContext";

const PageNotFound = () => {
  const { t } = useLanguage();

  return (
    <div className="grid min-h-screen place-items-center px-4 text-center">
      <div>
        <img src="/logo.png" alt="" className="mx-auto h-28 w-28" />
        <p className="font-display text-8xl font-bold">404</p>
        <Heading as="h1" className="mt-2">{t("notFound.title")}</Heading>
        <p className="mt-2 text-muted">{t("notFound.text")}</p>
        <Button to="/" size="lg" className="mt-6">{t("notFound.back")}</Button>
      </div>
    </div>
  );
};

export default PageNotFound;
