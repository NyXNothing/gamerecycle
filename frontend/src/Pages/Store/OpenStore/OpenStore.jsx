import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import Button from "@/Components/Atoms/Button";
import Card from "@/Components/Atoms/Card";
import Heading from "@/Components/Atoms/Heading";
import Input from "@/Components/Atoms/Input";
import Spinner from "@/Components/Atoms/Spinner";
import Textarea from "@/Components/Atoms/Textarea";
import FormField from "@/Components/Molecules/FormField";
import { useAuth } from "@/Contexts/AuthContext";
import { useLanguage } from "@/Contexts/LanguageContext";
import { useToast } from "@/Contexts/ToastContext";
import useFetch from "@/Hooks/useFetch";
import { getPublicSettings } from "@/Services/catalogService";
import { openStore } from "@/Services/shopService";

const OpenStore = () => {
  const { t, errorMessage } = useLanguage();
  const { hasStore, refreshUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const { data: settings } = useFetch(getPublicSettings, []);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [justOpened, setJustOpened] = useState(false);

  // User yang sudah punya toko dialihkan ke panel penjual, kecuali baru saja membuka toko di halaman ini.
  if (hasStore && !justOpened) return <Navigate to="/seller" replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { name, city, description } = e.target;

    setSaving(true);
    setErrors({});
    try {
      await openStore({ name: name.value, city: city.value || undefined, description: description.value });
      setJustOpened(true);
      await refreshUser();
      toast.success(t("store.opened"));
      navigate("/seller/listings/new");
    } catch (error) {
      setErrors(Object.fromEntries((error.details ?? []).map((detail) => [detail.field, detail.message])));
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <Heading as="h1">{t("store.openTitle")}</Heading>
        <p className="mt-2 text-ink-soft">{t("store.openText", { percent: settings?.admin_fee_percent ?? "..." })}</p>
      </div>

      <form onSubmit={handleSubmit}>
        <Card className="space-y-4">
          <FormField label={t("store.name")} name="name" error={errors.name}>
            <Input id="name" name="name" required minLength={3} maxLength={80} invalid={Boolean(errors.name)} />
          </FormField>
          <FormField label={t("store.city")} name="city">
            <Input id="city" name="city" maxLength={80} />
          </FormField>
          <FormField label={t("store.description")} name="description">
            <Textarea id="description" name="description" rows={3} maxLength={1000} />
          </FormField>
          <Button type="submit" size="lg" disabled={saving}>
            {saving && <Spinner size={18} />} {t("store.open")}
          </Button>
        </Card>
      </form>
    </div>
  );
};

export default OpenStore;
