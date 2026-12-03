import { useState } from "react";
import Button from "@/Components/Atoms/Button";
import Card from "@/Components/Atoms/Card";
import Input from "@/Components/Atoms/Input";
import Select from "@/Components/Atoms/Select";
import Spinner from "@/Components/Atoms/Spinner";
import Textarea from "@/Components/Atoms/Textarea";
import FormField from "@/Components/Molecules/FormField";
import GamePicker from "@/Components/Molecules/GamePicker";
import ImagePicker from "@/Components/Molecules/ImagePicker";
import PlatformThumb from "@/Components/Molecules/PlatformThumb";
import { useLanguage } from "@/Contexts/LanguageContext";
import { useToast } from "@/Contexts/ToastContext";
import { ACCESSORY_TYPES } from "@/Data/accessoryTypes";
import useFetch from "@/Hooks/useFetch";
import { getPlatforms, getPublicSettings } from "@/Services/catalogService";
import { formatRupiah } from "@/Utils/format";

const ITEM_TYPES = ["game", "console", "accessory"];
const CONDITIONS = ["new", "like_new", "used"];

// Form untuk memasang / mengubah barang jualan. `onSubmit` menerima FormData (teks + foto).
const ListingForm = ({ initial = null, onSubmit, submitLabel }) => {
  const { t, errorMessage } = useLanguage();
  const toast = useToast();

  const { data: platformData } = useFetch(getPlatforms, []);
  const { data: settings } = useFetch(getPublicSettings, []);

  const [form, setForm] = useState({
    item_type: initial?.item_type ?? "game",
    accessory_type: initial?.accessory_type ?? "controller",
    platform_id: initial?.platform_id ?? "",
    title: initial?.title ?? "",
    description: initial?.description ?? "",
    price: initial?.price ?? "",
    stock: initial?.stock ?? 1,
    item_condition: initial?.item_condition ?? "used",
  });
  const [game, setGame] = useState(
    initial?.game_id
      ? {
          id: initial.game_id,
          name: initial.game_name,
          primary_genre: initial.game_genre,
          on_pc: initial.game_on_pc,
          on_console: initial.game_on_console,
          on_mobile: initial.game_on_mobile,
        }
      : null
  );
  const [savedPhotos, setSavedPhotos] = useState(initial?.images ?? []); // foto lama yang masih dipakai
  const [newPhotos, setNewPhotos] = useState([]); // foto baru yang ditambahkan
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const setField = (field) => (event) => setForm({ ...form, [field]: event.target.value });
  const isAccessory = form.item_type === "accessory";

  // Pilihan platform menyesuaikan jenis barang: kaset hanya di platform tempat game itu rilis,
  // konsol hanya platform konsol, aksesoris boleh platform apa saja (atau universal).
  const platforms = platformData?.items ?? [];
  const platformChoices = platforms.filter((platform) => {
    if (form.item_type === "console") return platform.category === "console";
    if (form.item_type === "game") return !game || game[`on_${platform.category}`];
    return true;
  });
  const stillValid = platformChoices.some((p) => String(p.id) === String(form.platform_id));
  const platformId = stillValid ? String(form.platform_id) : isAccessory ? "" : String(platformChoices[0]?.id ?? "");
  const platformOptions = [
    ...(isAccessory ? [{ value: "", label: t("listing.universal") }] : []),
    ...platformChoices.map((p) => ({ value: p.id, label: p.name })),
  ];
  const selectedPlatform = platformChoices.find((p) => String(p.id) === platformId);

  const handleTypeChange = (itemType) => {
    setForm({ ...form, item_type: itemType, platform_id: "" });
    setGame(null);
  };

  const handleGamePick = (picked) => {
    setGame(picked);
    if (picked && !form.title) setForm({ ...form, title: picked.name });
  };

  const feePercent = settings?.admin_fee_percent ?? 0;
  const earning = Math.round(Number(form.price || 0) * (1 - feePercent / 100));

  const handleSubmit = async (event) => {
    event.preventDefault();

    const problems = {};
    if (form.item_type === "game" && !game) problems.game_id = t("listing.chooseGame");
    if (savedPhotos.length + newPhotos.length === 0) problems.images = t("listing.photoRequired");
    setErrors(problems);
    if (Object.keys(problems).length > 0) return;

    const data = new FormData();
    data.append("item_type", form.item_type);
    if (form.item_type === "game") data.append("game_id", game.id);
    if (isAccessory) data.append("accessory_type", form.accessory_type);
    if (platformId !== "") data.append("platform_id", platformId); // kosong = aksesoris universal
    ["title", "description", "price", "stock", "item_condition"].forEach((field) => data.append(field, form[field]));
    if (initial) data.append("keep_images", JSON.stringify(savedPhotos)); // foto lama yang tetap dipakai
    newPhotos.forEach((file) => data.append("images", file));

    setSaving(true);
    try {
      await onSubmit(data);
    } catch (error) {
      setErrors(Object.fromEntries((error.details ?? []).map((detail) => [detail.field, detail.message])));
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <Card className="space-y-5">
        <FormField label={t("listing.type")} name="item_type">
          <div className="grid grid-cols-3 gap-2">
            {ITEM_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                aria-pressed={form.item_type === type}
                onClick={() => handleTypeChange(type)}
                className={`cursor-pointer rounded-lg border px-2 py-2 text-sm font-semibold sm:px-3 sm:text-base ${
                  form.item_type === type ? "border-ink bg-lemon/40 text-ink" : "border-line bg-surface"
                }`}
              >
                {t(`listing.type.${type}`)}
              </button>
            ))}
          </div>
        </FormField>

        {form.item_type === "game" && (
          <FormField label={t("listing.game")} name="game_id" error={errors.game_id}>
            <GamePicker selected={game} onSelect={handleGamePick} />
          </FormField>
        )}

        {isAccessory && (
          <FormField label={t("listing.accessoryType")} name="accessory_type" error={errors.accessory_type}>
            <Select
              id="accessory_type"
              value={form.accessory_type}
              onChange={setField("accessory_type")}
              options={ACCESSORY_TYPES.map((item) => ({ value: item.value, label: t(`accessory.type.${item.value}`) }))}
            />
          </FormField>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label={isAccessory ? t("listing.compatiblePlatform") : t("listing.platform")} name="platform_id" error={errors.platform_id}>
            <Select id="platform_id" value={platformId} onChange={setField("platform_id")} options={platformOptions} />
            {selectedPlatform?.image_url && (
              <div className="mt-2 flex items-center gap-3 rounded-lg bg-paper p-2 text-xs text-muted">
                <PlatformThumb platform={selectedPlatform} size={56} />
                {t("listing.platformPreview", { name: selectedPlatform.name })}
              </div>
            )}
          </FormField>
          <FormField label={t("listing.condition")} name="item_condition">
            <Select
              id="item_condition"
              value={form.item_condition}
              onChange={setField("item_condition")}
              options={CONDITIONS.map((value) => ({ value, label: t(`status.${value}`) }))}
            />
          </FormField>
        </div>

        <FormField label={t("listing.title")} name="title" error={errors.title}>
          <Input id="title" value={form.title} onChange={setField("title")} maxLength={150} required invalid={Boolean(errors.title)} />
        </FormField>

        <FormField label={t("listing.description")} name="description" error={errors.description} hint={t("listing.descriptionHint")}>
          <Textarea id="description" value={form.description} onChange={setField("description")} maxLength={2000} required invalid={Boolean(errors.description)} />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label={t("listing.price")}
            name="price"
            error={errors.price}
            hint={form.price ? t("listing.earning", { amount: formatRupiah(earning), percent: feePercent }) : undefined}
          >
            <Input id="price" type="number" min="1000" step="1000" value={form.price} onChange={setField("price")} required invalid={Boolean(errors.price)} />
          </FormField>
          <FormField label={t("listing.stock")} name="stock" error={errors.stock}>
            <Input id="stock" type="number" min="1" max="999" value={form.stock} onChange={setField("stock")} required />
          </FormField>
        </div>

        <FormField label={t("listing.photos")} name="images" error={errors.images}>
          <ImagePicker files={newPhotos} onChange={setNewPhotos} existing={savedPhotos} onExistingChange={initial ? setSavedPhotos : undefined} />
        </FormField>

        <p className="rounded-lg bg-lemon/40 px-3 py-2 text-sm">{t("listing.reviewNotice")}</p>

        <Button type="submit" size="lg" disabled={saving || (!isAccessory && platformChoices.length === 0)} className="w-full sm:w-auto">
          {saving && <Spinner size={18} />} {submitLabel}
        </Button>
      </Card>
    </form>
  );
};

export default ListingForm;
