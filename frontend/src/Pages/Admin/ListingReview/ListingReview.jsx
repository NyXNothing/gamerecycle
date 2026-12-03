import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, ClipboardCheck, X } from "lucide-react";
import Badge from "@/Components/Atoms/Badge";
import Button from "@/Components/Atoms/Button";
import Card from "@/Components/Atoms/Card";
import Heading from "@/Components/Atoms/Heading";
import Textarea from "@/Components/Atoms/Textarea";
import EmptyState from "@/Components/Molecules/EmptyState";
import ErrorState from "@/Components/Molecules/ErrorState";
import PageLoader from "@/Components/Molecules/PageLoader";
import PriceTag from "@/Components/Molecules/PriceTag";
import StatusBadge from "@/Components/Molecules/StatusBadge";
import { useLanguage } from "@/Contexts/LanguageContext";
import { useToast } from "@/Contexts/ToastContext";
import useFetch from "@/Hooks/useFetch";
import { assetUrl } from "@/Services/api";
import { getListingsForReview, reviewListing } from "@/Services/adminService";

const TABS = ["pending", "approved", "rejected"];

// Satu barang yang diperiksa admin: foto, detail, lalu tombol Setujui / Tolak (+ alasan).
const ReviewCard = ({ listing, onReview }) => {
  const { t } = useLanguage();
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {listing.images.map((photo) => (
          <a key={photo} href={assetUrl(photo)} target="_blank" rel="noreferrer">
            <img src={assetUrl(photo)} alt="" className="h-28 w-28 rounded-lg border border-line object-cover" />
          </a>
        ))}
      </div>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-lg font-bold">{listing.title}</p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <Badge tone="brand">{listing.platform_name ?? t("listing.universal")}</Badge>
            {listing.item_type === "accessory" && <Badge>{t(`accessory.type.${listing.accessory_type}`)}</Badge>}
            <Badge>{t(`listing.type.${listing.item_type}`)}</Badge>
            <StatusBadge status={listing.item_condition} />
            {listing.game_name && (
              <Link to={`/games/${listing.game_id}`} className="text-xs font-semibold text-brand hover:underline">{listing.game_name}</Link>
            )}
          </div>
        </div>
        <div>
          <PriceTag amount={listing.price} />
          <p className="text-xs text-muted">{t("listing.stockLeft", { count: listing.stock })}</p>
        </div>
      </div>

      <p className="whitespace-pre-line text-sm text-ink-soft">{listing.description}</p>
      <p className="text-xs text-muted">
        {t("admin.seller")}: <b>{listing.owner_name}</b> ({listing.owner_email}) · {listing.store_name}
      </p>

      {listing.status === "rejected" && listing.review_note && (
        <p className="rounded-lg bg-coral/10 px-3 py-2 text-sm text-coral">{listing.review_note}</p>
      )}

      {rejecting ? (
        <div className="space-y-2">
          <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("admin.rejectReason")} maxLength={500} />
          <div className="flex gap-2">
            <Button size="sm" variant="danger" disabled={note.trim().length < 3} onClick={() => onReview(listing.id, "reject", note.trim())}>
              {t("admin.confirmReject")}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setRejecting(false)}>{t("common.cancel")}</Button>
          </div>
        </div>
      ) : (
        <div className="flex gap-2">
          {listing.status !== "approved" && (
            <Button size="sm" onClick={() => onReview(listing.id, "approve")}><Check size={16} /> {t("admin.approve")}</Button>
          )}
          {listing.status !== "rejected" && (
            <Button size="sm" variant="secondary" onClick={() => setRejecting(true)}><X size={16} /> {t("admin.reject")}</Button>
          )}
        </div>
      )}
    </Card>
  );
};

const ListingReview = () => {
  const { t, errorMessage } = useLanguage();
  const toast = useToast();
  const [tab, setTab] = useState("pending");
  const { data, loading, error, reload } = useFetch(() => getListingsForReview(tab), [tab]);

  const handleReview = async (id, decision, note) => {
    try {
      await reviewListing(id, decision, note);
      toast.success(t(decision === "approve" ? "admin.approved" : "admin.rejected"));
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <Heading as="h1">{t("admin.menu.review")}</Heading>
      <p className="max-w-2xl text-sm text-muted">{t("admin.reviewHint")}</p>

      <div className="flex gap-2" role="tablist">
        {TABS.map((status) => (
          <button
            key={status}
            role="tab"
            aria-selected={tab === status}
            onClick={() => setTab(status)}
            className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold ${tab === status ? "bg-night text-white dark:bg-lemon dark:text-night" : "bg-surface text-ink-soft hover:bg-ink/5"}`}
          >
            {t(`status.${status}`)}
          </button>
        ))}
      </div>

      {error && <ErrorState error={error} onRetry={reload} />}
      {loading && !data && <PageLoader />}
      {data &&
        (data.items.length === 0 ? (
          <EmptyState icon={ClipboardCheck} title={t("admin.reviewEmpty")} />
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            {data.items.map((listing) => <ReviewCard key={listing.id} listing={listing} onReview={handleReview} />)}
          </div>
        ))}
    </div>
  );
};

export default ListingReview;
