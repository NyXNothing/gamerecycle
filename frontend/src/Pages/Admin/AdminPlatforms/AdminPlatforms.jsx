import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import Badge from "@/Components/Atoms/Badge";
import Button from "@/Components/Atoms/Button";
import Card from "@/Components/Atoms/Card";
import Heading from "@/Components/Atoms/Heading";
import Input from "@/Components/Atoms/Input";
import Select from "@/Components/Atoms/Select";
import ErrorState from "@/Components/Molecules/ErrorState";
import FormField from "@/Components/Molecules/FormField";
import ImagePicker from "@/Components/Molecules/ImagePicker";
import PlatformThumb from "@/Components/Molecules/PlatformThumb";
import PageLoader from "@/Components/Molecules/PageLoader";
import { useLanguage } from "@/Contexts/LanguageContext";
import { useToast } from "@/Contexts/ToastContext";
import useFetch from "@/Hooks/useFetch";
import { createPlatform, deletePlatform, updatePlatform } from "@/Services/adminService";
import { getPlatforms } from "@/Services/catalogService";

const PlatformForm = ({ platform, onSubmit, onCancel }) => {
  const { t, errorMessage } = useLanguage();
  const toast = useToast();
  const [errors, setErrors] = useState({});
  const [image, setImage] = useState([]);
  const [removeImage, setRemoveImage] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { name, category, manufacturer, release_year } = e.target;

    // Dikirim sebagai FormData karena berisi foto.
    const data = new FormData();
    data.append("name", name.value);
    data.append("category", category.value);
    if (manufacturer.value) data.append("manufacturer", manufacturer.value);
    if (release_year.value) data.append("release_year", release_year.value);
    if (image[0]) data.append("image", image[0]);
    if (removeImage && !image[0]) data.append("remove_image", "true");

    setSaving(true);
    setErrors({});
    try {
      await onSubmit(data);
    } catch (error) {
      setErrors(Object.fromEntries((error.details ?? []).map((detail) => [detail.field, detail.message])));
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const savedImage = platform?.image_url && !removeImage ? [platform.image_url] : [];

  return (
    <form onSubmit={handleSubmit}>
      <Card className="grid gap-4 border-ink sm:grid-cols-2 lg:grid-cols-4">
        <FormField label={t("admin.platformName")} name="name" error={errors.name}>
          <Input id="name" name="name" defaultValue={platform?.name} placeholder="Nintendo Switch 2" required />
        </FormField>
        <FormField label={t("admin.category")} name="category">
          <Select id="category" name="category" defaultValue={platform?.category ?? "console"}
            options={["console", "pc", "mobile"].map((value) => ({ value, label: t(`platform.${value}`) }))} />
        </FormField>
        <FormField label={t("admin.manufacturer")} name="manufacturer">
          <Input id="manufacturer" name="manufacturer" defaultValue={platform?.manufacturer ?? ""} />
        </FormField>
        <FormField label={t("game.released")} name="release_year" error={errors.release_year}>
          <Input id="release_year" name="release_year" type="number" min="1970" max="2100" defaultValue={platform?.release_year ?? ""} />
        </FormField>

        <FormField label={t("admin.platformImage")} name="image" hint={t("admin.platformImageHint")} className="sm:col-span-2 lg:col-span-4">
          <div className="max-w-xs">
            <ImagePicker files={image} onChange={setImage} existing={savedImage} max={1} />
          </div>
          {platform?.image_url && image.length === 0 && (
            <label className="mt-2 flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" checked={removeImage} onChange={(e) => setRemoveImage(e.target.checked)} className="h-4 w-4 accent-coral" />
              {t("admin.removeImage")}
            </label>
          )}
        </FormField>

        <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
          <Button type="submit" disabled={saving}>{t("common.save")}</Button>
          <Button variant="ghost" onClick={onCancel}>{t("common.cancel")}</Button>
        </div>
      </Card>
    </form>
  );
};

const AdminPlatforms = () => {
  const { t, errorMessage } = useLanguage();
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(getPlatforms, []);
  const [editing, setEditing] = useState(null);

  const handleSave = async (form) => {
    if (editing.id) await updatePlatform(editing.id, form);
    else await createPlatform(form);
    toast.success(t("common.saved"));
    setEditing(null);
    reload();
  };

  const handleDelete = async (platform) => {
    if (!confirm(t("admin.confirmDeletePlatform", { name: platform.name }))) return;
    try {
      await deletePlatform(platform.id);
      toast.success(t("common.deleted"));
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Heading as="h1">{t("admin.menu.platforms")}</Heading>
        <Button onClick={() => setEditing({})}><Plus size={18} /> {t("admin.addPlatform")}</Button>
      </div>

      {editing && <PlatformForm key={editing.id ?? "new"} platform={editing.id ? editing : null} onSubmit={handleSave} onCancel={() => setEditing(null)} />}

      <Card className="overflow-x-auto p-0 sm:p-0">
        <table className="w-full text-left text-sm">
          <thead className="bg-night text-white">
            <tr>
              <th className="px-4 py-3">{t("admin.platformImage")}</th>
              <th className="px-4 py-3">{t("admin.platformName")}</th>
              <th className="px-4 py-3">{t("admin.category")}</th>
              <th className="px-4 py-3">{t("admin.manufacturer")}</th>
              <th className="px-4 py-3">{t("game.released")}</th>
              <th className="px-4 py-3 text-right">{t("common.actions")}</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((platform, index) => (
              <tr key={platform.id} className={index % 2 ? "bg-paper" : "bg-surface"}>
                <td className="px-4 py-3"><PlatformThumb platform={platform} size={48} /></td>
                <td className="px-4 py-3 font-semibold">{platform.name}</td>
                <td className="px-4 py-3"><Badge tone="brand">{t(`platform.${platform.category}`)}</Badge></td>
                <td className="px-4 py-3">{platform.manufacturer ?? "-"}</td>
                <td className="px-4 py-3">{platform.release_year ?? "-"}</td>
                <td className="space-x-2 px-4 py-3 text-right whitespace-nowrap">
                  <Button size="sm" variant="secondary" onClick={() => setEditing(platform)}><Pencil size={14} /> {t("common.edit")}</Button>
                  <Button size="sm" variant="danger" onClick={() => handleDelete(platform)} aria-label={t("common.delete")}><Trash2 size={14} /></Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
};

export default AdminPlatforms;
