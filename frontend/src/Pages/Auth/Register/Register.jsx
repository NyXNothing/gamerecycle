import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CheckCircle2, ExternalLink, MailCheck, RefreshCw } from "lucide-react";
import Button from "@/Components/Atoms/Button";
import Card from "@/Components/Atoms/Card";
import Heading from "@/Components/Atoms/Heading";
import Input from "@/Components/Atoms/Input";
import Spinner from "@/Components/Atoms/Spinner";
import FormField from "@/Components/Molecules/FormField";
import PasswordInput from "@/Components/Molecules/PasswordInput";
import { useAuth } from "@/Contexts/AuthContext";
import { useLanguage } from "@/Contexts/LanguageContext";
import api from "@/Services/api"; // Sesuaikan menjadi { api } jika di api.js memakai named export

const getWebmailUrl = (email) => {
  const lower = email.toLowerCase();
  if (lower.endsWith("@gmail.com") || lower.endsWith("@mhs.dinus.ac.id")) {
    return "https://google.com";
  }
  if (lower.endsWith("@yahoo.com") || lower.endsWith("@yahoo.co.id")) {
    return "https://yahoo.com";
  }
  if (lower.endsWith("@outlook.com") || lower.endsWith("@hotmail.com")) {
    return "https://live.com";
  }
  return "mailto:";
};

const Register = () => {
  const { t, errorMessage } = useLanguage();
  const { register } = useAuth();
  const navigate = useNavigate();

  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [mismatch, setMismatch] = useState(false);
  const [loading, setLoading] = useState(false);

  // State khusus layar verifikasi email
  const [sentEmail, setSentEmail] = useState("");
  const [verifyToken, setVerifyToken] = useState("");
  const [isVerified, setIsVerified] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const [resending, setResending] = useState(false);
  const [resendInfo, setResendInfo] = useState("");

  // Countdown tombol kirim ulang
  useEffect(() => {
    if (!sentEmail || isVerified || countdown <= 0) return;
    const timer = setInterval(() => setCountdown((prev) => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [sentEmail, isVerified, countdown]);

  // Polling setiap 4 detik untuk mengecek apakah user sudah klik link di email
  useEffect(() => {
    if (!sentEmail || isVerified) return;

    const interval = setInterval(async () => {
      try {
        const res = await api.get(`/auth/check-verification?email=${encodeURIComponent(sentEmail)}`);
        if (res?.verified) {
          setIsVerified(true);
          clearInterval(interval);
          setTimeout(() => {
            navigate("/login", { replace: true });
          }, 2000);
        }
      } catch {
        // Abaikan error jaringan sementara saat polling
      }
    }, 4000);

    return () => clearInterval(interval);
  }, [sentEmail, isVerified, navigate]);

  const handleResend = async () => {
    if (!verifyToken || resending) return;
    setResending(true);
    setResendInfo("");
    try {
      const res = await api.post("/auth/resend-verification", { token: verifyToken });
      if (res?.alreadyVerified) {
        setIsVerified(true);
        setTimeout(() => navigate("/login", { replace: true }), 1500);
        return;
      }
      if (res?.verifyToken) setVerifyToken(res.verifyToken);
      setCountdown(60);
      setResendInfo("Tautan verifikasi baru berhasil dikirim!");
    } catch (err) {
      setResendInfo(errorMessage(err));
    } finally {
      setResending(false);
    }
  };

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
        setVerifyToken(res.verifyToken || "");
        setCountdown(60);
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

  // TAMPILAN 1: SUDAH TERVERIFIKASI (OTOMATIS MUNCUL SAAT LINK DI EMAIL DIKLIK)
  if (sentEmail && isVerified) {
    return (
      <Card className="text-center">
        <CheckCircle2 size={52} className="mx-auto mb-3 text-mint" />
        <Heading as="h1" className="mb-2">Email Terverifikasi!</Heading>
        <p className="text-sm text-ink-soft">
          Akunmu sudah aktif. Mengarahkan ke halaman masuk...
        </p>
      </Card>
    );
  }

  // TAMPILAN 2: PANDUAN CEK EMAIL YANG JELAS & ANTI-BINGUNG
  if (sentEmail) {
    return (
      <Card className="text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-mint/15">
          <MailCheck size={32} className="text-mint" />
        </div>

        <Heading as="h1" className="mb-2">Satu Langkah Lagi!</Heading>
        <p className="text-sm text-ink-soft">
          Kami mengirim tautan aktivasi ke:
        </p>

        <div className="my-3 inline-block rounded-lg border border-white/10 bg-black/25 px-3.5 py-1.5 text-sm font-semibold text-brand">
          {sentEmail}
        </div>

        {/* Langkah visual 1-2-3 supaya tidak perlu baca paragraf panjang */}
        <div className="my-5 space-y-2.5 rounded-xl border border-white/10 bg-black/20 p-4 text-left text-sm text-ink-soft">
          <div className="flex items-start gap-2.5">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-bold text-black">1</span>
            <span>Buka kotak masuk atau folder <strong>Spam</strong> di emailmu.</span>
          </div>
          <div className="flex items-start gap-2.5">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-bold text-black">2</span>
            <span>Klik tombol <strong>Verifikasi Email</strong> di pesan dari GameRecycle.</span>
          </div>
          <div className="flex items-start gap-2.5">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-mint text-xs font-bold text-black">3</span>
            <span>Halaman ini akan otomatis lanjut setelah email dikonfirmasi.</span>
          </div>
        </div>

        {/* Tombol Utama: Buka Email */}
        <a
          href={getWebmailUrl(sentEmail)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-black transition hover:opacity-90"
        >
          <span>Buka Aplikasi Email</span>
          <ExternalLink size={16} />
        </a>

        {/* Status polling halus */}
        <div className="mt-3 flex items-center justify-center gap-2 text-xs text-muted">
          <Spinner size={13} />
          <span>Menunggu konfirmasi dari email...</span>
        </div>

        {/* Kirim Ulang Tautan */}
        <div className="mt-4 text-xs text-muted">
          Belum menerima email?{" "}
          {countdown > 0 ? (
            <span>Kirim ulang dalam {countdown}d</span>
          ) : (
            <button
              type="button"
              onClick={handleResend}
              disabled={resending}
              className="inline-flex items-center gap-1 font-semibold text-brand hover:underline"
            >
              <RefreshCw size={12} className={resending ? "animate-spin" : ""} />
              Kirim ulang email
            </button>
          )}
          {resendInfo && <p className="mt-1.5 font-medium text-mint">{resendInfo}</p>}
        </div>

        {/* Link Sekunder ke Login (diposisikan di paling bawah agar tidak salah klik) */}
        <div className="mt-6 border-t border-white/10 pt-4">
          <Link to="/login" className="text-xs text-muted hover:text-ink-soft hover:underline">
            Sudah klik verifikasi di email? Masuk ke akun
          </Link>
        </div>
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
