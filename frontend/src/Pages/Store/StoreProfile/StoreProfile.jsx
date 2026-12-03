import { useParams } from "react-router-dom";
import { MapPin, PackageSearch } from "lucide-react";
import Heading from "@/Components/Atoms/Heading";
import EmptyState from "@/Components/Molecules/EmptyState";
import ErrorState from "@/Components/Molecules/ErrorState";
import PageLoader from "@/Components/Molecules/PageLoader";
import ListingCard from "@/Components/Organisms/ListingCard";
import { useLanguage } from "@/Contexts/LanguageContext";
import useFetch from "@/Hooks/useFetch";
import { getStoreProfile } from "@/Services/catalogService";
import { formatDate } from "@/Utils/format";

const StoreProfile = () => {
  const { id } = useParams();
  const { t, lang } = useLanguage();
  const { data, loading, error, reload } = useFetch(() => getStoreProfile(id), [id]);

  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const { store, listings } = data;

  return (
    <div className="space-y-8">
      <header className="rounded-xl border border-line bg-surface p-6">
        <Heading as="h1">{store.name}</Heading>
        <p className="mt-1 flex flex-wrap items-center gap-x-4 text-sm text-muted">
          {store.city && <span className="flex items-center gap-1"><MapPin size={14} /> {store.city}</span>}
          <span>{t("store.since", { date: formatDate(store.created_at, lang) })}</span>
        </p>
        {store.description && <p className="mt-3 max-w-2xl text-ink-soft">{store.description}</p>}
      </header>

      {listings.length === 0 ? (
        <EmptyState icon={PackageSearch} title={t("store.emptyTitle")} />
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {listings.map((listing) => <ListingCard key={listing.id} listing={listing} />)}
        </div>
      )}
    </div>
  );
};

export default StoreProfile;
