import { useSearchParams } from "react-router-dom";
import { PackageSearch } from "lucide-react";
import Heading from "@/Components/Atoms/Heading";
import Select from "@/Components/Atoms/Select";
import EmptyState from "@/Components/Molecules/EmptyState";
import ErrorState from "@/Components/Molecules/ErrorState";
import FormField from "@/Components/Molecules/FormField";
import PageLoader from "@/Components/Molecules/PageLoader";
import Pagination from "@/Components/Molecules/Pagination";
import SearchBar from "@/Components/Molecules/SearchBar";
import ListingCard from "@/Components/Organisms/ListingCard";
import { useLanguage } from "@/Contexts/LanguageContext";
import { ACCESSORY_TYPES } from "@/Data/accessoryTypes";
import useDebounce from "@/Hooks/useDebounce";
import useFetch from "@/Hooks/useFetch";
import { getListings, getPlatforms } from "@/Services/catalogService";

// Menu Aksesoris: stik, headset, charger, kartu memori, kabel, case, dll.
// Semua filter disimpan di URL, sama seperti halaman Game dan Marketplace.
const Accessories = () => {
  const { t } = useLanguage();
  const [params, setParams] = useSearchParams();

  const search = params.get("search") ?? "";
  const page = Number(params.get("page") ?? 1);
  const values = {
    accessory_type: params.get("accessory_type") ?? "",
    platform_id: params.get("platform_id") ?? "",
    item_condition: params.get("item_condition") ?? "",
    sort: params.get("sort") ?? "newest",
  };

  const updateParams = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    if (!("page" in changes)) next.delete("page");
    setParams(next, { replace: true });
  };
  const onSelect = (field) => (event) => updateParams({ [field]: event.target.value });

  const debouncedSearch = useDebounce(search);
  const platforms = useFetch(getPlatforms, []);
  const listings = useFetch(
    () => getListings({ ...values, item_type: "accessory", search: debouncedSearch, page, limit: 12 }),
    [debouncedSearch, page, values.accessory_type, values.platform_id, values.item_condition, values.sort]
  );

  const platformOptions = [{ value: "", label: t("filter.any") }, ...(platforms.data?.items ?? []).map((p) => ({ value: p.id, label: p.name }))];
  const conditionOptions = [{ value: "", label: t("filter.any") }, ...["new", "like_new", "used"].map((value) => ({ value, label: t(`status.${value}`) }))];
  const sortOptions = ["newest", "price_asc", "price_desc"].map((value) => ({ value, label: t(`sort.${value}`) }));

  return (
    <div className="space-y-6">
      <div>
        <Heading as="h1">{t("acc.title")}</Heading>
        <p className="mt-1 max-w-2xl text-sm text-muted">{t("acc.intro")}</p>
      </div>

      <SearchBar value={search} onChange={(value) => updateParams({ search: value })} placeholder={t("nav.searchAccessories")} className="max-w-xl" />

      <section aria-label={t("acc.byType")}>
        <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2">
          {[{ value: "", icon: PackageSearch }, ...ACCESSORY_TYPES].map(({ value, icon: Icon }) => {
            const active = values.accessory_type === value;
            return (
              <button
                key={value || "all"}
                type="button"
                aria-pressed={active}
                onClick={() => updateParams({ accessory_type: value })}
                className={`flex w-24 shrink-0 cursor-pointer flex-col items-center gap-2 rounded-xl border p-3 text-center text-xs font-semibold ${
                  active ? "border-ink bg-lemon/40" : "border-line bg-surface hover:border-ink"
                }`}
              >
                <Icon size={28} />
                <span className="line-clamp-2">{value ? t(`accessory.type.${value}`) : t("acc.all")}</span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 rounded-xl border border-line bg-surface p-4 md:grid-cols-3">
        <FormField label={t("listing.compatiblePlatform")} name="platform_id">
          <Select id="platform_id" options={platformOptions} value={values.platform_id} onChange={onSelect("platform_id")} />
        </FormField>
        <FormField label={t("listing.condition")} name="item_condition">
          <Select id="item_condition" options={conditionOptions} value={values.item_condition} onChange={onSelect("item_condition")} />
        </FormField>
        <FormField label={t("filter.sort")} name="sort">
          <Select id="sort" options={sortOptions} value={values.sort} onChange={onSelect("sort")} />
        </FormField>
      </div>

      {listings.error && <ErrorState error={listings.error} onRetry={listings.reload} />}
      {listings.loading && !listings.data && <PageLoader />}

      {listings.data && (
        <>
          {listings.data.items.length === 0 ? (
            <EmptyState icon={PackageSearch} title={t("acc.emptyTitle")} text={t("acc.emptyText")} />
          ) : (
            <div className={`grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 ${listings.loading ? "opacity-60" : ""}`}>
              {listings.data.items.map((listing) => <ListingCard key={listing.id} listing={listing} />)}
            </div>
          )}
          <Pagination
            page={listings.data.pagination.page}
            totalPages={listings.data.pagination.total_pages}
            onChange={(next) => {
              updateParams({ page: next > 1 ? next : "" });
              window.scrollTo({ top: 0 });
            }}
          />
        </>
      )}
    </div>
  );
};

export default Accessories;
