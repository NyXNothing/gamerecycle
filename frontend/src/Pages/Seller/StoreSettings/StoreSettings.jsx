import { useState } from "react";
import Button from "@/Components/Atoms/Button";
import Card from "@/Components/Atoms/Card";
import Heading from "@/Components/Atoms/Heading";
import Input from "@/Components/Atoms/Input";
import Textarea from "@/Components/Atoms/Textarea";
import ErrorState from "@/Components/Molecules/ErrorState";
import FormField from "@/Components/Molecules/FormField";
import PageLoader from "@/Components/Molecules/PageLoader";
import { useLanguage } from "@/Contexts/LanguageContext";
import { useToast } from "@/Contexts/ToastContext";
import useFetch from "@/Hooks/useFetch";
import { getMyStore, updateMyStore } from "@/Services/shopService";

const StoreSettings = () => {
  const { t, errorMessage } = useLanguage();
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(getMyStore, []);
  const [saving, setSaving] = useState(false);

  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const { store } = data;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { name, city, description } = e.target;

    setSaving(true);
    try {
      await updateMyStore({ name: name.value, city: city.value || undefined, description: description.value });
      toast.success(t("common.saved"));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <Heading as="h1">{t("seller.menu.store")}</Heading>
      <form onSubmit={handleSubmit}>
        <Card className="space-y-4">
          <FormField label={t("store.name")} name="name">
            <Input id="name" name="name" defaultValue={store.name} required minLength={3} maxLength={80} />
          </FormField>
          <FormField label={t("store.city")} name="city">
            <Input id="city" name="city" defaultValue={store.city ?? ""} maxLength={80} />
          </FormField>
          <FormField label={t("store.description")} name="description">
            <Textarea id="description" name="description" defaultValue={store.description} rows={3} maxLength={1000} />
          </FormField>
          <Button type="submit" disabled={saving}>{t("common.saveChanges")}</Button>
        </Card>
      </form>
    </div>
  );
};

export default StoreSettings;
