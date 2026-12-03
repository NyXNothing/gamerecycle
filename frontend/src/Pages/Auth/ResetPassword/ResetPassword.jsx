import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { LinkIcon } from "lucide-react";
import Button from "@/Components/Atoms/Button";
import Card from "@/Components/Atoms/Card";
import Heading from "@/Components/Atoms/Heading";
import Spinner from "@/Components/Atoms/Spinner";
import FormField from "@/Components/Molecules/FormField";
import PasswordInput from "@/Components/Molecules/PasswordInput";
import { useLanguage } from "@/Contexts/LanguageContext";
import { useToast } from "@/Contexts/ToastContext";
import { resetPassword } from "@/Services/authService";

// Tautan di email berbentuk /reset-password?token=... (64 karakter heksadesimal)
const TOKEN_PATTERN = /^[a-f0-9]{64}$/;

const ResetPassword = () => {
  const { t, errorMessage } = useLanguage();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";

  const [error, setError] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [mismatch, setMismatch] = useState(false);
  const [linkInvalid, setLinkInvalid] = useState(!TOKEN_PATTERN.test(token));
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { password, confirm_password } = e.currentTarget;
    setMismatch(Boolean(confirm_password.value) && password.value !== confirm_password.value);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { password, confirm_password } = e.target;

    if (password.value !== confirm_password.value) {
      setMismatch(true);
      confirm_password.focus();
      return;
    }

    setLoading(true);
    setError("");
    setFieldError("");
    try {
      await resetPassword(token, password.value);
      toast.success(t("auth.resetDone"));
      navigate("/login", { replace: true });
    } catch (err) {
      if (err.code === "INVALID_RESET_TOKEN") setLinkInvalid(true);
      else {
        setFieldError(err.details?.find((detail) => detail.field === "password")?.message ?? "");
        setError(errorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  };

  if (linkInvalid) {
    return (
      <Card className="text-center">
        <LinkIcon size={44} className="mx-auto mb-3 text-coral" />
        <Heading as="h1" className="mb-3">{t("auth.resetInvalid")}</Heading>
        <p className="text-ink-soft">{t("auth.resetInvalidText")}</p>
        <Button to="/forgot-password" className="mt-6">{t("auth.requestNew")}</Button>
      </Card>
    );
  }

  return (
    <Card>
      <Heading as="h1" className="mb-2">{t("auth.resetTitle")}</Heading>
      <p className="mb-6 text-sm text-muted">{t("auth.resetText")}</p>

      <form onSubmit={handleSubmit} onChange={handleChange} className="space-y-4">
        <FormField label={t("auth.newPassword")} name="password" error={fieldError} hint={t("auth.passwordHint")}>
          <PasswordInput id="password" name="password" minLength={8} required autoComplete="new-password" invalid={Boolean(fieldError)} />
        </FormField>
        <FormField label={t("auth.confirmPassword")} name="confirm_password" error={mismatch ? t("auth.passwordMismatch") : undefined}>
          <PasswordInput id="confirm_password" name="confirm_password" minLength={8} required autoComplete="new-password" invalid={mismatch} />
        </FormField>

        {error && <p role="alert" className="rounded-lg bg-coral/10 px-3 py-2 text-sm font-medium text-coral">{error}</p>}

        <Button type="submit" size="lg" className="w-full" disabled={loading || mismatch}>
          {loading && <Spinner size={18} />} {t("auth.resetButton")}
        </Button>
      </form>

      <p className="mt-4 text-center text-sm">
        <Link to="/login" className="font-semibold text-brand hover:underline">{t("auth.backToLogin")}</Link>
      </p>
    </Card>
  );
};

export default ResetPassword;
