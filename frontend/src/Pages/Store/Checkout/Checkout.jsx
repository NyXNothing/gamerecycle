import { useState, useEffect, useCallback } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import Button from "@/Components/Atoms/Button";
import Card from "@/Components/Atoms/Card";
import Heading from "@/Components/Atoms/Heading";
import Input from "@/Components/Atoms/Input";
import Spinner from "@/Components/Atoms/Spinner";
import Textarea from "@/Components/Atoms/Textarea";
import FormField from "@/Components/Molecules/FormField";
import PriceTag from "@/Components/Molecules/PriceTag";
import { useAuth } from "@/Contexts/AuthContext";
import { useCart } from "@/Contexts/CartContext";
import { useLanguage } from "@/Contexts/LanguageContext";
import { useToast } from "@/Contexts/ToastContext";
import { checkout, getOrderPaymentStatus } from "@/Services/shopService";
import { formatRupiah } from "@/Utils/format";

const Checkout = () => {
  const { t, errorMessage } = useLanguage();
  const { user } = useAuth();
  const { items, subtotal, can_checkout: canCheckout, clear } = useCart();
  const toast = useToast();
  const navigate = useNavigate();

  const [paymentMethod, setPaymentMethod] = useState("midtrans"); // 'midtrans' or 'cod'
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [paymentInitiated, setPaymentInitiated] = useState(false);

  // Midtrans Snap payment methods enabled (configured in Midtrans Dashboard)
  // All go through Snap popup - Midtrans handles the method selection inside
  const MIDTRANS_METHODS = ["midtrans"];

  const checkPaymentAndRedirect = useCallback(async (oid) => {
    if (!oid) return;
    try {
      const response = await getOrderPaymentStatus(oid);
      const { order } = response.data || response;
      if (order.payment_status === "paid") {
        clear();
        toast.success(t("checkout.paymentSuccess"));
        navigate("/orders");
      } else if (order.payment_status === "pending_payment") {
        toast.info(t("checkout.paymentPending"));
        navigate("/orders");
      } else {
        toast.error(t("checkout.paymentFailed"));
      }
    } catch (error) {
      console.error("Check payment status error:", error);
      toast.error(t("checkout.paymentFailed"));
    }
  }, [clear, navigate, toast, t]);

  const loadMidtransSnap = useCallback((token, oid) => {
    if (window.snap) {
      window.snap.pay(token, {
        onSuccess: () => checkPaymentAndRedirect(oid),
        onPending: () => {
          toast.info(t("checkout.paymentPending"));
          navigate("/orders");
        },
        onError: () => toast.error(t("checkout.paymentFailed")),
        onClose: () => checkPaymentAndRedirect(oid),
      });
    } else {
      const script = document.createElement("script");
      script.src = "https://app.sandbox.midtrans.com/snap/snap.js";
      script.setAttribute("data-client-key", import.meta.env.VITE_MIDTRANS_CLIENT_KEY || "");
      script.onload = () => {
        if (window.snap) {
          window.snap.pay(token, {
            onSuccess: () => checkPaymentAndRedirect(oid),
            onPending: () => {
              toast.info(t("checkout.paymentPending"));
              navigate("/orders");
            },
            onError: () => toast.error(t("checkout.paymentFailed")),
            onClose: () => checkPaymentAndRedirect(oid),
          });
        }
      };
      document.head.appendChild(script);
    }
  }, [checkPaymentAndRedirect, toast, t, navigate]);

  // Handle Midtrans callback (finish/error/pending)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const status = params.get("status");
    const orderIdFromUrl = params.get("order_id");

    if (status && orderIdFromUrl) {
      if (status === "success") {
        toast.success(t("checkout.paymentSuccess"));
        clear();
        navigate("/orders");
      } else if (status === "pending") {
        toast.info(t("checkout.paymentPending"));
        navigate("/orders");
      } else if (status === "error") {
        toast.error(t("checkout.paymentFailed"));
      }
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [toast, t, clear, navigate]);

  if (items.length === 0 || !canCheckout) return <Navigate to="/cart" replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { shipping_name, shipping_phone, shipping_address } = e.target;

    setSaving(true);
    setErrors({});
    try {
      const response = await checkout({
        shipping_name: shipping_name.value,
        shipping_phone: shipping_phone.value,
        shipping_address: shipping_address.value,
        payment_method: paymentMethod,
      });

      const { order } = response.data || response;

if (paymentMethod === "cod") {
  clear();
  toast.success(t("checkout.success"));
  navigate("/orders");
} else if (order?.snapToken) {
  // Midtrans Snap popup
  setPaymentInitiated(true);
  loadMidtransSnap(order.snapToken, order.id);
} else if (order?.redirectUrl) {
  // Fallback: redirect if no snap token
  setPaymentInitiated(true);
  window.location.href = order.redirectUrl;
} else {
  clear();
  toast.success(t("checkout.success"));
  navigate("/orders");
}

    } catch (error) {
      setErrors(Object.fromEntries((error.details ?? []).map((detail) => [detail.field, detail.message])));
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  if (paymentInitiated) {
    return (
      <div className="space-y-6">
        <Heading as="h1">{t("checkout.title")}</Heading>
        <Card className="text-center py-12">
          <Spinner size={32} className="mx-auto mb-4" />
          <p className="text-lg">{t("checkout.redirecting")}</p>
          <p className="text-sm text-muted mt-2">{t("checkout.redirectingText")}</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Heading as="h1">{t("checkout.title")}</Heading>

      <form onSubmit={handleSubmit} className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
        <Card className="space-y-4">
          <Heading as="h3">{t("checkout.shipping")}</Heading>
          <FormField label={t("checkout.name")} name="shipping_name" error={errors.shipping_name}>
            <Input id="shipping_name" name="shipping_name" defaultValue={user.name} required />
          </FormField>
          <FormField label={t("checkout.phone")} name="shipping_phone" error={errors.shipping_phone}>
            <Input id="shipping_phone" name="shipping_phone" type="tel" placeholder="08xxxxxxxxxx" required />
          </FormField>
          <FormField label={t("checkout.address")} name="shipping_address" error={errors.shipping_address}>
            <Textarea id="shipping_address" name="shipping_address" rows={3} required />
          </FormField>

          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-ink-soft">{t("checkout.payment")}</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              <label
                className={`cursor-pointer rounded-lg border px-3 py-2 text-sm font-semibold ${
                  paymentMethod === "midtrans" ? "border-ink bg-lemon/40 text-ink" : "border-line bg-surface"
                }`}
              >
                <input type="radio" name="payment" value="midtrans" checked={paymentMethod === "midtrans"} onChange={() => setPaymentMethod("midtrans")} className="sr-only" />
                {t("payment.midtrans")}
              </label>
              <label
                className={`cursor-pointer rounded-lg border px-3 py-2 text-sm font-semibold ${
                  paymentMethod === "cod" ? "border-ink bg-lemon/40 text-ink" : "border-line bg-surface"
                }`}
              >
                <input type="radio" name="payment" value="cod" checked={paymentMethod === "cod"} onChange={() => setPaymentMethod("cod")} className="sr-only" />
                {t("payment.cod")}
              </label>
            </div>
          </fieldset>
        </Card>

        <Card className="space-y-4 lg:sticky lg:top-24">
          <Heading as="h3">{t("cart.summary")}</Heading>
          <ul className="space-y-2 text-sm">
            {items.map((item) => (
              <li key={item.listing_id} className="flex justify-between gap-3">
                <span className="line-clamp-1">{item.quantity} × {item.title}</span>
                <span className="shrink-0 font-semibold">{formatRupiah(item.price * item.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-between border-t border-line pt-3">
            <span className="font-semibold">{t("cart.total")}</span>
            <PriceTag amount={subtotal} size="lg" />
          </div>
          <Button type="submit" size="lg" className="w-full" disabled={saving}>
            {saving && <Spinner size={18} />} {t("checkout.pay")}
          </Button>
        </Card>
      </form>
    </div>
  );
};

export default Checkout;
