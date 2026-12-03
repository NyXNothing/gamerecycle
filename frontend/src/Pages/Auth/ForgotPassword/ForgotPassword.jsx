import { useState } from "react";
import { Link } from "react-router-dom";
import { MailCheck } from "lucide-react";
import Button from "@/Components/Atoms/Button";
import Card from "@/Components/Atoms/Card";
import Heading from "@/Components/Atoms/Heading";
import Input from "@/Components/Atoms/Input";
import Spinner from "@/Components/Atoms/Spinner";
import FormField from "@/Components/Molecules/FormField";
import { useLanguage } from "@/Contexts/LanguageContext";
import { forgotPassword } from "@/Services/authService";

const ForgotPassword = () => {
  const { t, lang, errorMessage } = useLanguage();
  const [sentTo, setSentTo] = useState(null); // email tujuan setelah permintaan terkirim
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const email = e.target.email.value.trim();

    setLoading(true);
    setError("");
    try {
      await forgotPassword(email, lang); // bahasa email mengikuti bahasa yang sedang dipilih
      setSentTo(email);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  if (sentTo) {
    return (
      <Card className="text-center">
        <MailCheck size={44} className="mx-auto mb-3 text-mint" />
        <Heading as="h1" className="mb-3">{t("auth.checkEmail")}</Heading>
        <p className="text-ink-soft">{t("auth.forgotSent", { email: sentTo })}</p>
        <Button to="/login" variant="secondary" className="mt-6">{t("auth.backToLogin")}</Button>
      </Card>
    );
  }

  return (
    <Card>
      <Heading as="h1" className="mb-2">{t("auth.forgotTitle")}</Heading>
      <p className="mb-6 text-sm text-muted">{t("auth.forgotText")}</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField label={t("auth.email")} name="email">
          <Input id="email" type="email" name="email" placeholder="nama@email.com" required autoComplete="email" />
        </FormField>

        {error && <p role="alert" className="rounded-lg bg-coral/10 px-3 py-2 text-sm font-medium text-coral">{error}</p>}

        <Button type="submit" size="lg" className="w-full" disabled={loading}>
          {loading && <Spinner size={18} />} {t("auth.forgotSend")}
        </Button>
      </form>

      <p className="mt-4 text-center text-sm">
        <Link to="/login" className="font-semibold text-brand hover:underline">{t("auth.backToLogin")}</Link>
      </p>
    </Card>
  );
};

export default ForgotPassword;
