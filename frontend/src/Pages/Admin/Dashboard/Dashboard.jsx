import { Link } from "react-router-dom";
import Card from "@/Components/Atoms/Card";
import Heading from "@/Components/Atoms/Heading";
import ErrorState from "@/Components/Molecules/ErrorState";
import PageLoader from "@/Components/Molecules/PageLoader";
import StatCard from "@/Components/Molecules/StatCard";
import { useLanguage } from "@/Contexts/LanguageContext";
import useFetch from "@/Hooks/useFetch";
import { getAdminStats } from "@/Services/adminService";
import { formatRupiah } from "@/Utils/format";

const Dashboard = () => {
  const { t } = useLanguage();
  const { data, loading, error, reload } = useFetch(getAdminStats, []);

  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const pending = data.listings_by_status.pending ?? 0;

  return (
    <div className="space-y-6">
      <Heading as="h1">{t("admin.menu.dashboard")}</Heading>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard tone="highlight" label={t("admin.revenue")} value={formatRupiah(data.admin_revenue)} hint={t("admin.feeRate", { percent: data.admin_fee_percent })} />
        <StatCard label={t("seller.grossSales")} value={formatRupiah(data.gross_sales)} />
        <StatCard label={t("admin.orders")} value={data.orders} />
        <StatCard label={t("admin.users")} value={data.users} hint={t("admin.stores", { count: data.stores })} />
        <StatCard label={t("admin.menu.games")} value={data.games} />
        <StatCard label={t("admin.menu.platforms")} value={data.platforms} />
      </div>

      <Card className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Heading as="h3">{t("admin.pendingTitle")}</Heading>
          <p className="mt-1 text-sm text-muted">{t("admin.pendingText", { count: pending })}</p>
        </div>
        <Link to="/admin/review" className="rounded-lg bg-brand px-4 py-2 font-semibold text-on-brand hover:bg-brand-dark">
          {t("admin.menu.review")}
        </Link>
      </Card>
    </div>
  );
};

export default Dashboard;
