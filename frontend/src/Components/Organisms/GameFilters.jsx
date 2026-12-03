import FormField from "@/Components/Molecules/FormField";
import Select from "@/Components/Atoms/Select";
import { useLanguage } from "@/Contexts/LanguageContext";

const RATING_STEPS = [0, 3, 3.5, 4, 4.5];
const PRICE_STEPS = [0, 100000, 150000, 200000, 300000];
const SORTS = ["popular", "rating", "newest", "price_asc", "price_desc", "name"];

// `values` = filter yang sedang aktif, `onChange({ nama: nilai })` memperbarui satu filter.
const GameFilters = ({ genres = [], values, onChange }) => {
  const { t } = useLanguage();

  const genreOptions = [{ value: "", label: t("filter.allGenres") }, ...genres.map((g) => ({ value: g.name, label: `${g.name} (${g.count})` }))];
  const platformOptions = ["", "pc", "console", "mobile"].map((value) => ({ value, label: t(`platform.${value || "all"}`) }));
  const ratingOptions = RATING_STEPS.map((value) => ({ value, label: value ? `≥ ${value}` : t("filter.any") }));
  const priceOptions = PRICE_STEPS.map((value) => ({ value, label: value ? `≤ Rp ${value / 1000}rb` : t("filter.any") }));
  const sortOptions = SORTS.map((value) => ({ value, label: t(`sort.${value}`) }));

  return (
    <div className="grid grid-cols-2 gap-3 rounded-xl border border-line bg-surface p-4 md:grid-cols-5">
      <FormField label={t("filter.genre")} name="genre">
        <Select id="genre" options={genreOptions} value={values.genre} onChange={(e) => onChange({ genre: e.target.value })} />
      </FormField>
      <FormField label={t("filter.platform")} name="platform">
        <Select id="platform" options={platformOptions} value={values.platform} onChange={(e) => onChange({ platform: e.target.value })} />
      </FormField>
      <FormField label={t("filter.rating")} name="min_rating">
        <Select id="min_rating" options={ratingOptions} value={values.min_rating} onChange={(e) => onChange({ min_rating: e.target.value })} />
      </FormField>
      <FormField label={t("filter.refPrice")} name="max_price">
        <Select id="max_price" options={priceOptions} value={values.max_price} onChange={(e) => onChange({ max_price: e.target.value })} />
      </FormField>
      <FormField label={t("filter.sort")} name="sort">
        <Select id="sort" options={sortOptions} value={values.sort} onChange={(e) => onChange({ sort: e.target.value })} />
      </FormField>
    </div>
  );
};

export default GameFilters;
