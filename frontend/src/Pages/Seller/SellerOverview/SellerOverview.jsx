import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import Button from "@/Components/Atoms/Button";
import Card from "@/Components/Atoms/Card";
import Heading from "@/Components/Atoms/Heading";
import ErrorState from "@/Components/Molecules/ErrorState";
import PageLoader from "@/Components/Molecules/PageLoader";
import StatCard from "@/Components/Molecules/StatCard";
import { useLanguage } from "@/Contexts/LanguageContext";
import useFetch from "@/Hooks/useFetch";
import { getPublicSettings } from "@/Services/catalogService";
import { getSellerSummary } from "@/Services/sellerService";
import { formatRupiah } from "@/Utils/format";

const SellerOverview = () => {
  const { t } = useLanguage();
  const { data, loading, error, reload } = useFetch(getSellerSummary, []);
  const { data: settings } = useFetch(getPublicSettings, []);

  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const byStatus = data.listings_by_status;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Heading as="h1">{t("seller.overview")}</Heading>
        <Button to="/seller/listings/new"><Plus size={18} /> {t("seller.addItem")}</Button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label={t("seller.itemsSold")} value={data.items_sold} />
        <StatCard label={t("seller.grossSales")} value={formatRupiah(data.gross_sales)} />
        <StatCard label={t("seller.adminFees")} value={formatRupiah(data.admin_fees)} hint={t("seller.feeHint", { percent: settings?.admin_fee_percent ?? "" })} />
        <StatCard tone="highlight" label={t("seller.netEarnings")} value={formatRupiah(data.net_earnings)} />
      </div>

      <Card>
        <Heading as="h3" className="mb-3">{t("seller.listingStatus")}</Heading>
        <div className="flex flex-wrap gap-6">
          {["approved", "pending", "rejected"].map((status) => (
            <div key={status}>
              <p className="font-display text-2xl font-bold tabular-nums">{byStatus[status] ?? 0}</p>
              <p className="text-sm text-muted">{t(`status.${status}`)}</p>
            </div>
          ))}
        </div>
        <Link to="/seller/listings" className="mt-4 inline-block text-sm font-semibold text-brand hover:underline">{t("seller.manageListings")}</Link>
      </Card>
    </div>
  );
};

export default SellerOverview;
