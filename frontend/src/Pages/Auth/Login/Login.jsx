import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Button from "@/Components/Atoms/Button";
import Card from "@/Components/Atoms/Card";
import Heading from "@/Components/Atoms/Heading";
import Input from "@/Components/Atoms/Input";
import Spinner from "@/Components/Atoms/Spinner";
import FormField from "@/Components/Molecules/FormField";
import PasswordInput from "@/Components/Molecules/PasswordInput";
import { useAuth } from "@/Contexts/AuthContext";
import { useLanguage } from "@/Contexts/LanguageContext";

const Login = () => {
  const { t, errorMessage } = useLanguage();
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const email = e.target.email.value;
    const password = e.target.password.value;

    setLoading(true);
    setError("");
    try {
      const user = await login(email, password);
      // Kembali ke halaman yang tadi dituju, atau ke panel Admin jika yang login Admin.
      navigate(location.state?.from ?? (user.role === "admin" ? "/admin" : "/"), { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <Heading as="h1" className="mb-6">{t("auth.login")}</Heading>

      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField label={t("auth.email")} name="email">
          <Input id="email" type="email" name="email" placeholder="nama@email.com" required autoComplete="email" />
        </FormField>
        <FormField label={t("auth.password")} name="password">
          <PasswordInput id="password" name="password" required autoComplete="current-password" />
        </FormField>

        <div className="-mt-2 text-right">
          <Link to="/forgot-password" className="text-sm font-semibold text-brand hover:underline">{t("auth.forgot")}</Link>
        </div>

        {error && <p role="alert" className="rounded-lg bg-coral/10 px-3 py-2 text-sm font-medium text-coral">{error}</p>}

        <Button type="submit" size="lg" className="w-full" disabled={loading}>
          {loading && <Spinner size={18} />} {t("auth.login")}
        </Button>
      </form>

      <p className="mt-4 text-center text-sm text-muted">
        {t("auth.noAccount")}{" "}
        <Link to="/register" className="font-semibold text-brand hover:underline">{t("auth.register")}</Link>
      </p>
    </Card>
  );
};

export default Login;
