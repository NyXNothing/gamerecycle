import { useState } from "react";
import Button from "@/Components/Atoms/Button";
import Card from "@/Components/Atoms/Card";
import Input from "@/Components/Atoms/Input";
import Select from "@/Components/Atoms/Select";
import Textarea from "@/Components/Atoms/Textarea";
import FormField from "@/Components/Molecules/FormField";
import ImagePicker from "@/Components/Molecules/ImagePicker";
import { useLanguage } from "@/Contexts/LanguageContext";
import { useToast } from "@/Contexts/ToastContext";

const PLATFORM_FLAGS = ["on_pc", "on_console", "on_mobile"];
const GAME_TYPES = ["", "Singleplayer", "Multiplayer", "Both"];

// Form admin untuk menambah / mengubah kaset game di katalog.
const GameAdminForm = ({ game = null, onSubmit, onCancel }) => {
  const { t, errorMessage } = useLanguage();
  const toast = useToast();
  const [cover, setCover] = useState([]);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const form = e.target;

    const data = new FormData();
    ["name", "primary_genre", "rating", "release_year", "reference_price", "playtime", "metacritic", "esrb_rating", "game_type", "description"].forEach(
      (field) => form[field].value && data.append(field, form[field].value)
    );
    PLATFORM_FLAGS.forEach((flag) => data.append(flag, form[flag].checked));
    if (cover[0]) data.append("cover", cover[0]);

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

  return (
    <form onSubmit={handleSubmit}>
      <Card className="space-y-4 border-brand">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label={t("admin.gameName")} name="name" error={errors.name} className="sm:col-span-2">
            <Input id="name" name="name" defaultValue={game?.name} required />
          </FormField>
          <FormField label={t("filter.genre")} name="primary_genre" error={errors.primary_genre}>
            <Input id="primary_genre" name="primary_genre" defaultValue={game?.primary_genre} required list="genre-list" />
            <datalist id="genre-list">
              {["Action", "Adventure", "RPG", "Shooter", "Strategy", "Sports", "Racing", "Puzzle", "Indie", "Simulation"].map((g) => <option key={g} value={g} />)}
            </datalist>
          </FormField>
          <FormField label={t("game.released")} name="release_year" error={errors.release_year}>
            <Input id="release_year" name="release_year" type="number" min="1970" max="2100" defaultValue={game?.release_year ?? new Date().getFullYear()} required />
          </FormField>
          <FormField label={t("admin.refPriceRp")} name="reference_price" error={errors.reference_price}>
            <Input id="reference_price" name="reference_price" type="number" min="10000" step="1000" defaultValue={game?.reference_price} required />
          </FormField>
          <FormField label={t("admin.ratingField")} name="rating" error={errors.rating}>
            <Input id="rating" name="rating" type="number" min="0" max="5" step="0.01" defaultValue={game?.rating ?? 0} />
          </FormField>
          <FormField label="Metacritic" name="metacritic">
            <Input id="metacritic" name="metacritic" type="number" min="0" max="100" defaultValue={game?.metacritic ?? ""} />
          </FormField>
          <FormField label={t("game.playtime")} name="playtime">
            <Input id="playtime" name="playtime" type="number" min="0" defaultValue={game?.playtime ?? 0} />
          </FormField>
          <FormField label="ESRB" name="esrb_rating">
            <Input id="esrb_rating" name="esrb_rating" defaultValue={game?.esrb_rating ?? ""} />
          </FormField>
          <FormField label={t("admin.gameType")} name="game_type">
            <Select id="game_type" name="game_type" defaultValue={game?.game_type ?? ""} options={GAME_TYPES.map((v) => ({ value: v, label: v || "-" }))} />
          </FormField>
        </div>

        <fieldset>
          <legend className="mb-1 text-sm font-semibold text-ink-soft">{t("game.platforms")}</legend>
          <div className="flex flex-wrap gap-4">
            {PLATFORM_FLAGS.map((flag) => (
              <label key={flag} className="flex cursor-pointer items-center gap-2">
                <input type="checkbox" name={flag} defaultChecked={game?.[flag]} className="h-4 w-4 accent-brand" />
                {t(`platform.${flag.replace("on_", "")}`)}
              </label>
            ))}
          </div>
          {errors.on_pc && <p className="mt-1 text-xs font-medium text-coral">{errors.on_pc}</p>}
        </fieldset>

        <FormField label={t("listing.description")} name="description">
          <Textarea id="description" name="description" rows={3} defaultValue={game?.description ?? ""} maxLength={2000} />
        </FormField>

        <FormField label={t("admin.cover")} name="cover" hint={t("admin.coverHint")}>
          <ImagePicker files={cover} onChange={setCover} existing={game?.cover_url ? [game.cover_url] : []} max={1} />
        </FormField>

        <div className="flex gap-2">
          <Button type="submit" disabled={saving}>{t("common.save")}</Button>
          <Button variant="ghost" onClick={onCancel}>{t("common.cancel")}</Button>
        </div>
      </Card>
    </form>
  );
};

export default GameAdminForm;
