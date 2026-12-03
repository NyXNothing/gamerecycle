import { ShoppingCart } from "lucide-react";
import Button from "@/Components/Atoms/Button";
import Card from "@/Components/Atoms/Card";
import Heading from "@/Components/Atoms/Heading";
import EmptyState from "@/Components/Molecules/EmptyState";
import PriceTag from "@/Components/Molecules/PriceTag";
import CartItemRow from "@/Components/Organisms/CartItemRow";
import { useCart } from "@/Contexts/CartContext";
import { useLanguage } from "@/Contexts/LanguageContext";

const Cart = () => {
  const { t } = useLanguage();
  const { items, subtotal, can_checkout: canCheckout, count } = useCart();

  if (items.length === 0) {
    return (
      <EmptyState
        icon={ShoppingCart}
        title={t("cart.emptyTitle")}
        text={t("cart.emptyText")}
        action={<Button to="/market">{t("home.browse")}</Button>}
      />
    );
  }

  return (
    <div className="space-y-6">
      <Heading as="h1">{t("cart.title")}</Heading>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
        <Card>
          <ul className="divide-y divide-line">
            {items.map((item) => <CartItemRow key={item.listing_id} item={item} />)}
          </ul>
        </Card>

        <Card className="space-y-4 lg:sticky lg:top-24">
          <Heading as="h3">{t("cart.summary")}</Heading>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted">{t("cart.items", { count })}</span>
            <PriceTag amount={subtotal} size="lg" />
          </div>
          <p className="text-xs text-muted">{t("cart.noExtraFee")}</p>
          {!canCheckout && <p className="rounded-lg bg-coral/10 px-3 py-2 text-xs font-medium text-coral">{t("cart.fixIssues")}</p>}
          {canCheckout ? (
            <Button to="/checkout" size="lg" className="w-full">{t("cart.checkout")}</Button>
          ) : (
            <Button size="lg" className="w-full" disabled>{t("cart.checkout")}</Button>
          )}
        </Card>
      </div>
    </div>
  );
};

export default Cart;
