import { Link } from "react-router-dom";
import { Pencil, Plus, Tag, Trash2 } from "lucide-react";
import Button from "@/Components/Atoms/Button";
import Card from "@/Components/Atoms/Card";
import Heading from "@/Components/Atoms/Heading";
import EmptyState from "@/Components/Molecules/EmptyState";
import ErrorState from "@/Components/Molecules/ErrorState";
import PageLoader from "@/Components/Molecules/PageLoader";
import StatusBadge from "@/Components/Molecules/StatusBadge";
import ListingThumbnail from "@/Components/Molecules/ListingThumbnail";
import { useLanguage } from "@/Contexts/LanguageContext";
import { useToast } from "@/Contexts/ToastContext";
import useFetch from "@/Hooks/useFetch";
import { archiveListing, getMyListings } from "@/Services/sellerService";
import { formatRupiah } from "@/Utils/format";

const MyListings = () => {
  const { t, errorMessage } = useLanguage();
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(getMyListings, []);

  const handleDelete = async (listing) => {
    if (!confirm(t("seller.confirmDelete", { title: listing.title }))) return;
    try {
      await archiveListing(listing.id);
      toast.success(t("seller.deleted"));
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
        <Heading as="h1">{t("seller.menu.listings")}</Heading>
        <Button to="/seller/listings/new"><Plus size={18} /> {t("seller.addItem")}</Button>
      </div>

      {data.items.length === 0 ? (
        <EmptyState icon={Tag} title={t("seller.emptyTitle")} text={t("seller.emptyText")} action={<Button to="/seller/listings/new">{t("seller.addItem")}</Button>} />
      ) : (
        <Card className="overflow-x-auto p-0 sm:p-0">
          <table className="w-full text-left text-sm">
            <thead className="bg-night text-white">
              <tr>
                <th className="px-4 py-3">{t("listing.title")}</th>
                <th className="px-4 py-3">{t("listing.price")}</th>
                <th className="px-4 py-3">{t("listing.stock")}</th>
                <th className="px-4 py-3">{t("common.status")}</th>
                <th className="px-4 py-3 text-right">{t("common.actions")}</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((listing, index) => (
                <tr key={listing.id} className={index % 2 ? "bg-paper" : "bg-surface"}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-paper">
                        <ListingThumbnail listing={listing} />
                      </div>
                      <div className="min-w-0">
                        <Link to={`/market/${listing.id}`} className="line-clamp-1 font-semibold hover:underline">{listing.title}</Link>
                        <p className="text-xs text-muted">{listing.platform_name ?? t("listing.universal")}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-semibold">{formatRupiah(listing.price)}</td>
                  <td className="px-4 py-3">{listing.stock}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={listing.status} />
                    {listing.status === "rejected" && listing.review_note && (
                      <p className="mt-1 max-w-48 text-xs text-coral">{listing.review_note}</p>
                    )}
                  </td>
                  <td className="space-x-2 px-4 py-3 text-right whitespace-nowrap">
                    <Button to={`/seller/listings/${listing.id}/edit`} size="sm" variant="secondary"><Pencil size={14} /> {t("common.edit")}</Button>
                    <Button size="sm" variant="danger" onClick={() => handleDelete(listing)} aria-label={t("common.delete")}><Trash2 size={14} /></Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
};

export default MyListings;
