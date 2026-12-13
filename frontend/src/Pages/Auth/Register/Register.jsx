import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MailCheck } from "lucide-react";
import Button from "@/Components/Atoms/Button";
import Card from "@/Components/Atoms/Card";
import Heading from "@/Components/Atoms/Heading";
import Input from "@/Components/Atoms/Input";
import Spinner from "@/Components/Atoms/Spinner";
import FormField from "@/Components/Molecules/FormField";
import PasswordInput from "@/Components/Molecules/PasswordInput";
import { useAuth } from "@/Contexts/AuthContext";
import { useLanguage } from "@/Contexts/LanguageContext";

const Register = () => {
  const { t, errorMessage } = useLanguage();
  const { register } = useAuth();
  const navigate = useNavigate();

  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [mismatch, setMismatch] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sentEmail, setSentEmail] = useState("");

  const handleChange = (e) => {
    const { password, confirm_password } = e.currentTarget;
    setMismatch(Boolean(confirm_password.value) && password.value !== confirm_password.value);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { name, email, password, confirm_password } = e.target;

    if (password.value !== confirm_password.value) {
      setMismatch(true);
      confirm_password.focus();
      return;
    }

    setLoading(true);
    setError("");
    setFieldErrors({});
    try {
      const res = await register(name.value, email.value, password.value);
      if (res?.requiresVerification) {
        setSentEmail(email.value);
      } else {
        navigate("/", { replace: true });
      }
    } catch (err) {
      setFieldErrors(Object.fromEntries((err.details ?? []).map((detail) => [detail.field, detail.message])));
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  if (sentEmail) {
    return (
      <Card className="text-center">
        <MailCheck size={44} className="mx-auto mb-3 text-mint" />
        <Heading as="h1" className="mb-3">Cek emailmu</Heading>
        <p className="text-ink-soft">
          Kami sudah mengirim tautan verifikasi ke <strong>{sentEmail}</strong>. Klik tombol di email tersebut untuk mengaktifkan akunmu (berlaku 60 menit).
        </p>
        <Button to="/login" variant="secondary" className="mt-6">
          {t("auth.backToLogin")}
        </Button>
      </Card>
    );
  }

  return (
    <Card>
      <Heading as="h1" className="mb-6">{t("auth.register")}</Heading>

      <form onSubmit={handleSubmit} onChange={handleChange} className="space-y-4">
        <FormField label={t("auth.name")} name="name" error={fieldErrors.name}>
          <Input id="name" name="name" required autoComplete="name" invalid={Boolean(fieldErrors.name)} />
        </FormField>
        <FormField label={t("auth.email")} name="email" error={fieldErrors.email}>
          <Input id="email" type="email" name="email" required autoComplete="email" invalid={Boolean(fieldErrors.email)} />
        </FormField>
        <FormField label={t("auth.password")} name="password" error={fieldErrors.password} hint={t("auth.passwordHint")}>
          <PasswordInput id="password" name="password" minLength={8} required autoComplete="new-password" invalid={Boolean(fieldErrors.password)} />
        </FormField>
        <FormField label={t("auth.confirmPassword")} name="confirm_password" error={mismatch ? t("auth.passwordMismatch") : undefined}>
          <PasswordInput id="confirm_password" name="confirm_password" minLength={8} required autoComplete="new-password" invalid={mismatch} />
        </FormField>

        {error && <p role="alert" className="rounded-lg bg-coral/10 px-3 py-2 text-sm font-medium text-coral">{error}</p>}

        <Button type="submit" size="lg" className="w-full" disabled={loading || mismatch}>
          {loading && <Spinner size={18} />} {t("auth.register")}
        </Button>
      </form>

      <p className="mt-4 text-center text-sm text-muted">
        {t("auth.haveAccount")}{" "}
        <Link to="/login" className="font-semibold text-brand hover:underline">{t("auth.login")}</Link>
      </p>
    </Card>
  );
};

export default Register;
