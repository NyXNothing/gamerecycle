import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ExternalLink, KeyRound, RefreshCw } from "lucide-react";
import Button from "@/Components/Atoms/Button";
import Card from "@/Components/Atoms/Card";
import Heading from "@/Components/Atoms/Heading";
import Input from "@/Components/Atoms/Input";
import Spinner from "@/Components/Atoms/Spinner";
import FormField from "@/Components/Molecules/FormField";
import PasswordInput from "@/Components/Molecules/PasswordInput";
import { useAuth } from "@/Contexts/AuthContext";
import { useLanguage } from "@/Contexts/LanguageContext";
import { api } from "@/Services/api";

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
  const { register, verifyEmail } = useAuth();
  const navigate = useNavigate();

  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [mismatch, setMismatch] = useState(false);
  const [loading, setLoading] = useState(false);

  // State untuk layar verifikasi OTP
  const [sentEmail, setSentEmail] = useState("");
  const [verifyToken, setVerifyToken] = useState("");
  const [otpDigits, setOtpDigits] = useState(["", "", "", "", "", ""]);
  const [verifying, setVerifying] = useState(false);
  const [otpError, setOtpError] = useState("");
  const [countdown, setCountdown] = useState(60);
  const [resending, setResending] = useState(false);
  const [resendInfo, setResendInfo] = useState("");
  const inputRefs = useRef([]);

  useEffect(() => {
    if (!sentEmail || countdown <= 0) return;
    const timer = setInterval(() => setCountdown((prev) => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [sentEmail, countdown]);

  // Auto-fokus ke kotak OTP pertama saat layar verifikasi muncul
  useEffect(() => {
    if (sentEmail) {
      inputRefs.current[0]?.focus();
    }
  }, [sentEmail]);

  const submitOtp = async (code) => {
    if (code.length !== 6 || verifying) return;
    setVerifying(true);
    setOtpError("");
    try {
      await verifyEmail(verifyToken, code);
      // Berhasil verifikasi -> langsung masuk ke halaman utama (auto-login)
      navigate("/", { replace: true });
    } catch (err) {
      setOtpError(err?.message || errorMessage(err));
      setOtpDigits(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
    } finally {
      setVerifying(false);
    }
  };

  const handleOtpChange = (index, value) => {
    const digit = value.replace(/\D/g, "").slice(-1);
    const next = [...otpDigits];
    next[index] = digit;
    setOtpDigits(next);
    setOtpError("");

    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    const joined = next.join("");
    if (joined.length === 6) {
      submitOtp(joined);
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    const next = ["", "", "", "", "", ""];
    pasted.split("").forEach((char, idx) => {
      next[idx] = char;
    });
    setOtpDigits(next);
    if (pasted.length === 6) {
      submitOtp(pasted);
    } else {
      inputRefs.current[pasted.length]?.focus();
    }
  };

  const handleResend = async () => {
    if (!verifyToken || resending) return;
    setResending(true);
    setResendInfo("");
    setOtpError("");
    try {
      const res = await api.post("/auth/resend-verification", { token: verifyToken });
      if (res?.verifyToken) setVerifyToken(res.verifyToken);
      setOtpDigits(["", "", "", "", "", ""]);
      setCountdown(60);
      setResendInfo("Kode OTP baru telah dikirim ke emailmu!");
      inputRefs.current[0]?.focus();
    } catch (err) {
      setOtpError(err?.message || errorMessage(err));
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

  // LAYAR VERIFIKASI OTP 6 DIGIT
  if (sentEmail) {
    return (
      <Card className="text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-brand/15">
          <KeyRound size={30} className="text-brand" />
        </div>

        <Heading as="h1" className="mb-2">Masukkan Kode OTP</Heading>
        <p className="text-sm text-ink-soft">
          Kami telah mengirim 6 digit kode verifikasi ke:
        </p>

        <div className="my-2.5 inline-block rounded-lg border border-white/10 bg-black/25 px-3.5 py-1.5 text-sm font-semibold text-brand">
          {sentEmail}
        </div>

        {/* 6 Kotak Input OTP */}
        <div className="my-6 flex justify-center gap-2 sm:gap-3" onPaste={handleOtpPaste}>
          {otpDigits.map((digit, index) => (
            <input
              key={index}
              ref={(el) => (inputRefs.current[index] = el)}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              disabled={verifying}
              onChange={(e) => handleOtpChange(index, e.target.value)}
              onKeyDown={(e) => handleOtpKeyDown(index, e)}
              className="h-12 w-10 sm:h-14 sm:w-12 rounded-xl border border-white/15 bg-black/30 text-center text-xl font-bold text-white outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/30 disabled:opacity-50"
            />
          ))}
        </div>

        {otpError && (
          <p role="alert" className="mb-4 rounded-lg bg-coral/10 px-3 py-2 text-sm font-medium text-coral">
            {otpError}
          </p>
        )}

        <Button
          type="button"
          size="lg"
          className="w-full"
          disabled={verifying || otpDigits.join("").length < 6}
          onClick={() => submitOtp(otpDigits.join(""))}
        >
          {verifying && <Spinner size={18} />} Verifikasi & Masuk
        </Button>

        {/* Shortcut Buka Email */}
        <div className="mt-4">
          <a
            href={getWebmailUrl(sentEmail)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-soft hover:text-brand"
          >
            <span>Buka aplikasi email (cek kotak masuk / spam)</span>
            <ExternalLink size={13} />
          </a>
        </div>

        {/* Kirim Ulang OTP */}
        <div className="mt-4 text-xs text-muted">
          Tidak menerima kode?{" "}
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
              Kirim ulang kode
            </button>
          )}
          {resendInfo && <p className="mt-1.5 font-medium text-mint">{resendInfo}</p>}
        </div>

        {/* Tombol Ubah Email */}
        <div className="mt-6 border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={() => {
              setSentEmail("");
              setOtpDigits(["", "", "", "", "", ""]);
              setOtpError("");
            }}
            className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-ink-soft hover:underline"
          >
            <ArrowLeft size={13} />
            Salah ketik email? Daftar ulang
          </button>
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
