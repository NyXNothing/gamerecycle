import Button from "@/Components/Atoms/Button";
import Card from "@/Components/Atoms/Card";
import PriceTag from "@/Components/Molecules/PriceTag";
import StatusBadge from "@/Components/Molecules/StatusBadge";
import { useLanguage } from "@/Contexts/LanguageContext";
import { formatDate, formatRupiah } from "@/Utils/format";

// Satu pesanan milik pembeli. Jika barang sudah dikirim penjual, pembeli bisa mengonfirmasi diterima.
const OrderCard = ({ order, onConfirm }) => {
  const { t, lang } = useLanguage();

  return (
    <Card>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <div>
          <p className="font-display font-bold">{t("order.number", { id: order.id })}</p>
          <p className="text-xs text-muted">{formatDate(order.created_at, lang)} · {t(`payment.${order.payment_method}`)}</p>
        </div>
        <PriceTag amount={order.total} />
      </div>

      <ul className="divide-y divide-line">
        {order.items.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="font-semibold">{item.title}</p>
              <p className="text-xs text-muted">
                {item.quantity} × {formatRupiah(item.unit_price)} · {item.store_name}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <StatusBadge status={item.status} />
              {item.status === "shipped" && (
                <Button size="sm" variant="accent" onClick={() => onConfirm(item.id)}>{t("order.received")}</Button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
};

export default OrderCard;
