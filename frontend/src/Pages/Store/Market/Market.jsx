import { useSearchParams } from "react-router-dom";
import { PackageSearch } from "lucide-react";
import Heading from "@/Components/Atoms/Heading";
import Select from "@/Components/Atoms/Select";
import EmptyState from "@/Components/Molecules/EmptyState";
import ErrorState from "@/Components/Molecules/ErrorState";
import FormField from "@/Components/Molecules/FormField";
import PlatformThumb from "@/Components/Molecules/PlatformThumb";
import PageLoader from "@/Components/Molecules/PageLoader";
import Pagination from "@/Components/Molecules/Pagination";
import SearchBar from "@/Components/Molecules/SearchBar";
import ListingCard from "@/Components/Organisms/ListingCard";
import { useLanguage } from "@/Contexts/LanguageContext";
import useDebounce from "@/Hooks/useDebounce";
import useFetch from "@/Hooks/useFetch";
import { getListings, getPlatforms } from "@/Services/catalogService";

const Market = () => {
  const { t } = useLanguage();
  const [params, setParams] = useSearchParams();

  const search = params.get("search") ?? "";
  const page = Number(params.get("page") ?? 1);
  const values = {
    item_type: params.get("item_type") ?? "",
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
    () => getListings({ ...values, search: debouncedSearch, page, limit: 12 }),
    [debouncedSearch, page, values.item_type, values.platform_id, values.item_condition, values.sort]
  );

  const typeOptions = [
    { value: "", label: t("filter.any") },
    { value: "game", label: t("listing.type.game") },
    { value: "console", label: t("listing.type.console") },
    { value: "accessory", label: t("listing.type.accessory") },
  ];
  const platformOptions = [
    { value: "", label: t("filter.any") },
    ...(platforms.data?.items ?? []).map((p) => ({ value: p.id, label: p.name })),
  ];
  const conditionOptions = [
    { value: "", label: t("filter.any") },
    ...["new", "like_new", "used"].map((value) => ({ value, label: t(`status.${value}`) })),
  ];
  const sortOptions = ["newest", "price_asc", "price_desc"].map((value) => ({ value, label: t(`sort.${value}`) }));

  return (
    <div className="space-y-6">
      <Heading as="h1">{t("market.title")}</Heading>

      <SearchBar value={search} onChange={(value) => updateParams({ search: value })} placeholder={t("market.search")} className="max-w-xl" />

      {platforms.data?.items.length > 0 && (
        <section aria-label={t("market.byConsole")}>
          <p className="mb-2 text-sm font-semibold text-ink-soft">{t("market.byConsole")}</p>
          <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2">
            {platforms.data.items.map((platform) => {
              const active = String(platform.id) === values.platform_id;
              return (
                <button
                  key={platform.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => updateParams({ platform_id: active ? "" : platform.id })}
                  className={`flex w-28 shrink-0 cursor-pointer flex-col items-center gap-2 rounded-xl border p-3 text-center text-xs font-semibold ${
                    active ? "border-ink bg-lemon/40" : "border-line bg-surface hover:border-ink"
                  }`}
                >
                  <PlatformThumb platform={platform} size={64} className="border-0" />
                  <span className="line-clamp-2">{platform.name}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <div className="grid grid-cols-2 gap-3 rounded-xl border border-line bg-surface p-4 md:grid-cols-4">
        <FormField label={t("listing.type")} name="item_type">
          <Select id="item_type" options={typeOptions} value={values.item_type} onChange={onSelect("item_type")} />
        </FormField>
        <FormField label={t("listing.platform")} name="platform_id">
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
            <EmptyState icon={PackageSearch} title={t("market.emptyTitle")} text={t("market.emptyText")} />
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

export default Market;
