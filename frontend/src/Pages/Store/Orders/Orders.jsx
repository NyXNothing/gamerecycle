import { Package } from "lucide-react";
import Button from "@/Components/Atoms/Button";
import Heading from "@/Components/Atoms/Heading";
import EmptyState from "@/Components/Molecules/EmptyState";
import ErrorState from "@/Components/Molecules/ErrorState";
import PageLoader from "@/Components/Molecules/PageLoader";
import OrderCard from "@/Components/Organisms/OrderCard";
import { useLanguage } from "@/Contexts/LanguageContext";
import { useToast } from "@/Contexts/ToastContext";
import useFetch from "@/Hooks/useFetch";
import { confirmReceived, getOrders } from "@/Services/shopService";

const Orders = () => {
  const { t, errorMessage } = useLanguage();
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(getOrders, []);

  const handleConfirm = async (itemId) => {
    try {
      await confirmReceived(itemId);
      toast.success(t("order.confirmed"));
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  return (
    <div className="space-y-6">
      <Heading as="h1">{t("order.title")}</Heading>

      {data.items.length === 0 ? (
        <EmptyState icon={Package} title={t("order.emptyTitle")} action={<Button to="/market">{t("home.browse")}</Button>} />
      ) : (
        <div className="space-y-4">
          {data.items.map((order) => <OrderCard key={order.id} order={order} onConfirm={handleConfirm} />)}
        </div>
      )}
    </div>
  );
};

export default Orders;
