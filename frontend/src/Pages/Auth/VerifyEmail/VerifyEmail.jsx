import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CheckCircle2, LinkIcon } from "lucide-react";
import Button from "@/Components/Atoms/Button";
import Card from "@/Components/Atoms/Card";
import Heading from "@/Components/Atoms/Heading";
import Spinner from "@/Components/Atoms/Spinner";
import { api, saveAuth } from "@/Services/api";

const VerifyEmail = () => {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";

  const [status, setStatus] = useState(token ? "loading" : "error");
  const [errorText, setErrorText] = useState("Tautan verifikasi tidak valid atau sudah kedaluwarsa.");
  const calledRef = useRef(false);

  useEffect(() => {
    if (!token || calledRef.current) return;
    calledRef.current = true;

    api
      .post("/auth/verify-email", { token })
      .then((data) => {
        if (data?.token && data?.user) {
          saveAuth(data);
        }
        setStatus("success");
        setTimeout(() => {
          window.location.replace("/");
        }, 1200);
      })
      .catch((err) => {
        setStatus("error");
        setErrorText(err?.message || "Tautan verifikasi tidak valid atau sudah kedaluwarsa.");
      });
  }, [token]);

  if (status === "loading") {
    return (
      <Card className="text-center py-8">
        <Spinner size={36} className="mx-auto mb-3" />
        <Heading as="h1" className="mb-2">Memverifikasi email...</Heading>
        <p className="text-sm text-muted">Mohon tunggu sebentar.</p>
      </Card>
    );
  }

  if (status === "error") {
    return (
      <Card className="text-center">
        <LinkIcon size={44} className="mx-auto mb-3 text-coral" />
        <Heading as="h1" className="mb-3">Verifikasi Gagal</Heading>
        <p className="text-ink-soft">{errorText}</p>
        <Button to="/register" className="mt-6">Daftar Ulang</Button>
      </Card>
    );
  }

  return (
    <Card className="text-center">
      <CheckCircle2 size={44} className="mx-auto mb-3 text-mint" />
      <Heading as="h1" className="mb-3">Email Terverifikasi!</Heading>
      <p className="text-ink-soft">Akun kamu sudah aktif. Mengalihkan ke halaman utama...</p>
    </Card>
  );
};

export default VerifyEmail;
