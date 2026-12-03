import { Package } from "lucide-react";
import Button from "@/Components/Atoms/Button";
import Card from "@/Components/Atoms/Card";
import Heading from "@/Components/Atoms/Heading";
import EmptyState from "@/Components/Molecules/EmptyState";
import ErrorState from "@/Components/Molecules/ErrorState";
import PageLoader from "@/Components/Molecules/PageLoader";
import StatusBadge from "@/Components/Molecules/StatusBadge";
import { useLanguage } from "@/Contexts/LanguageContext";
import { useToast } from "@/Contexts/ToastContext";
import useFetch from "@/Hooks/useFetch";
import { getIncomingOrders, markShipped } from "@/Services/sellerService";
import { formatDate, formatRupiah } from "@/Utils/format";

const SellerOrders = () => {
  const { t, lang, errorMessage } = useLanguage();
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(getIncomingOrders, []);

  const handleShip = async (itemId) => {
    try {
      await markShipped(itemId);
      toast.success(t("seller.shipped"));
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  return (
    <div className="space-y-6">
      <Heading as="h1">{t("seller.menu.orders")}</Heading>

      {data.items.length === 0 ? (
        <EmptyState icon={Package} title={t("seller.noOrders")} />
      ) : (
        <div className="space-y-4">
          {data.items.map((item) => (
            <Card key={item.id} className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-display font-bold">{item.quantity} × {item.title}</p>
                  <p className="text-xs text-muted">{t("order.number", { id: item.order_id })} · {formatDate(item.created_at, lang)}</p>
                </div>
                <StatusBadge status={item.status} />
              </div>

              <div className="grid gap-3 text-sm sm:grid-cols-2">
                <div className="rounded-lg bg-paper p-3">
                  <p className="font-semibold">{item.shipping_name} <span className="font-normal text-muted">({item.shipping_phone})</span></p>
                  <p className="whitespace-pre-line text-ink-soft">{item.shipping_address}</p>
                </div>
                <dl className="space-y-1">
                  <div className="flex justify-between"><dt className="text-muted">{t("seller.grossSales")}</dt><dd>{formatRupiah(item.unit_price * item.quantity)}</dd></div>
                  <div className="flex justify-between"><dt className="text-muted">{t("seller.adminFees")}</dt><dd className="text-coral">− {formatRupiah(item.admin_fee)}</dd></div>
                  <div className="flex justify-between border-t border-line pt-1 font-semibold"><dt>{t("seller.netEarnings")}</dt><dd>{formatRupiah(item.seller_earning)}</dd></div>
                </dl>
              </div>

              {item.status === "paid" && (
                <Button size="sm" variant="accent" onClick={() => handleShip(item.id)}>{t("seller.markShipped")}</Button>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default SellerOrders;
