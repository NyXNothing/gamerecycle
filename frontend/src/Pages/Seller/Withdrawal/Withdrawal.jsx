import { useState } from "react";
import { Banknote, ArrowUpRight, Loader2, AlertCircle, CheckCircle, XCircle, Clock, HelpCircle, Calculator } from "lucide-react";
import Button from "@/Components/Atoms/Button";
import Card from "@/Components/Atoms/Card";
import Heading from "@/Components/Atoms/Heading";
import Input from "@/Components/Atoms/Input";
import Spinner from "@/Components/Atoms/Spinner";
import FormField from "@/Components/Molecules/FormField";
import PriceTag from "@/Components/Molecules/PriceTag";
import Badge from "@/Components/Atoms/Badge";
import { useLanguage } from "@/Contexts/LanguageContext";
import useFetch from "@/Hooks/useFetch";
import { useToast } from "@/Contexts/ToastContext";
import { getBalance, getWithdrawals, requestWithdrawal } from "@/Services/shopService";
import { formatRupiah } from "@/Utils/format";

const STATUS_BADGES = {
  pending: { tone: "warning", icon: Clock },
  processing: { tone: "info", icon: Loader2 },
  completed: { tone: "success", icon: CheckCircle },
  rejected: { tone: "danger", icon: XCircle },
  failed: { tone: "danger", icon: AlertCircle },
};

const Withdrawal = () => {
  const { t } = useLanguage();
  const toast = useToast();

  const { data: balance, loading: balanceLoading, error: balanceError, reload: reloadBalance } = useFetch(getBalance, []);
  const { data: withdrawals, loading: withdrawalsLoading, reload: reloadWithdrawals } = useFetch(getWithdrawals, []);

  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [form, setForm] = useState({
    bank_name: "",
    bank_account: "",
    account_holder: "",
    amount: "",
  });

  const availableBalance = balance?.available_balance ?? 0;
  const totalEarned = balance?.total_earned ?? 0;
  const totalWithdrawn = balance?.total_withdrawn ?? 0;
  const adminFeePercent = 5;

  // Calculate fees based on requested amount (or full balance if not specified)
  const requestedAmount = form.amount ? Math.round(Number(form.amount)) : availableBalance;
  const cappedAmount = Math.min(Math.max(requestedAmount, 0), availableBalance);
  const adminFee = Math.round((cappedAmount * adminFeePercent) / 100);
  const netAmount = cappedAmount - adminFee;
  const isValidAmount = cappedAmount >= 10000 && cappedAmount <= 50000000;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormErrors({});

    try {
      await requestWithdrawal({ ...form, amount: cappedAmount });
      toast.success(t("seller.withdrawalSubmitted"));
      setShowModal(false);
      setForm({ bank_name: "", bank_account: "", account_holder: "", amount: "" });
      reloadBalance();
      reloadWithdrawals();
    } catch (error) {
      setFormErrors(Object.fromEntries((error.details ?? []).map((detail) => [detail.field, detail.message])));
      toast.error(t("error.VALIDATION_ERROR"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    if (formErrors[name]) {
      setFormErrors({ ...formErrors, [name]: undefined });
    }
  };

  if (balanceLoading && !balance) return <div className="flex justify-center py-12"><Spinner size={32} /></div>;
  if (balanceError) return <div className="text-center py-12 text-muted">{t("error.SERVER_ERROR")}</div>;

  const StatusBadge = ({ status }) => {
    const config = STATUS_BADGES[status] || { tone: "default", icon: HelpCircle };
    const Icon = config.icon;
    return (
      <Badge tone={config.tone} className="gap-1">
        <Icon size={12} />
        {t(`seller.withdrawal${status.charAt(0).toUpperCase() + status.slice(1)}`)}
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      <Heading as="h1">{t("seller.withdrawals")}</Heading>

      {/* Balance Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        <Card className="space-y-2">
          <p className="text-sm text-muted">{t("seller.totalEarned")}</p>
          <PriceTag amount={totalEarned} size="lg" />
        </Card>
        <Card className="space-y-2">
          <p className="text-sm text-muted">{t("seller.totalWithdrawn")}</p>
          <PriceTag amount={totalWithdrawn} size="lg" tone="muted" />
        </Card>
        <Card className="space-y-2 lg:col-span-2">
          <p className="text-sm text-muted">{t("seller.availableBalance")}</p>
          <PriceTag amount={availableBalance} size="xl" tone="highlight" />
          {availableBalance > 0 && (
            <p className="text-xs text-success font-medium flex items-center gap-1">
              <ArrowUpRight size={12} /> {t("seller.fullWithdrawalEstimate")} {formatRupiah(availableBalance - Math.round((availableBalance * adminFeePercent) / 100))} ({t("seller.withdrawalFeeLabel", { percent: adminFeePercent })} {formatRupiah(Math.round((availableBalance * adminFeePercent) / 100))})
            </p>
          )}
        </Card>
      </div>

      {/* Request Withdrawal Button */}
      {availableBalance >= 10000 && (
        <Button onClick={() => setShowModal(true)} size="lg" className="w-full sm:w-auto" disabled={submitting}>
          <Banknote size={18} /> {t("seller.requestWithdrawal")}
        </Button>
      )}

      {/* Withdrawal History */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <Heading as="h3">{t("seller.withdrawals")}</Heading>
        </div>

        {withdrawalsLoading && !withdrawals ? (
          <div className="flex justify-center py-8"><Spinner size={24} /></div>
        ) : withdrawals?.items?.length === 0 ? (
          <div className="text-center py-8 text-muted">
            <Banknote size={32} className="mx-auto mb-3 opacity-50" />
            <p className="font-semibold">{t("seller.noWithdrawals")}</p>
            <p className="text-sm mt-1">{t("seller.availableBalance")} {formatRupiah(availableBalance)}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted border-b border-line">
                  <th className="pb-3 font-semibold">{t("common.date")}</th>
                  <th className="pb-3 font-semibold">{t("seller.withdrawalAmount")}</th>
                  <th className="pb-3 font-semibold">{t("seller.withdrawalFee")}</th>
                  <th className="pb-3 font-semibold">{t("seller.withdrawalNet")}</th>
                  <th className="pb-3 font-semibold">{t("seller.bankName")}</th>
                  <th className="pb-3 font-semibold">{t("common.status")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {withdrawals.items.map((w) => (
                  <tr key={w.id} className="hover:bg-muted/30">
                    <td className="py-3 text-muted">{new Date(w.created_at).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</td>
                    <td className="py-3 font-semibold tabular-nums">{formatRupiah(w.amount)}</td>
                    <td className="py-3 text-muted tabular-nums">{formatRupiah(w.admin_fee)}</td>
                    <td className="py-3 font-semibold tabular-nums text-success">{formatRupiah(w.net_amount)}</td>
                    <td className="py-3">
                      <div className="font-medium">{w.bank_name}</div>
                      <div className="text-xs text-muted">{w.bank_account} • {w.account_holder}</div>
                    </td>
                    <td className="py-3"><StatusBadge status={w.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Withdrawal Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setShowModal(false)}>
          <Card className="w-full max-w-md space-y-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <Heading as="h3">{t("seller.requestWithdrawal")}</Heading>
              <button onClick={() => setShowModal(false)} className="text-muted hover:text-ink">✕</button>
            </div>

            <div className="space-y-3 text-sm text-muted p-3 rounded-lg bg-lemon/20 border border-lemon/30">
              <div className="flex justify-between"><span>{t("seller.availableBalance")}</span><span className="font-semibold">{formatRupiah(availableBalance)}</span></div>
              <div className="flex justify-between"><span>{t("seller.requestedAmount")}</span><span className="font-semibold">{formatRupiah(cappedAmount)}</span></div>
              <div className="flex justify-between"><span>{t("seller.withdrawalFeeLabel", { percent: adminFeePercent })}</span><span className="font-semibold">-{formatRupiah(adminFee)}</span></div>
              <div className="flex justify-between border-t border-lemon/30 pt-3"><span className="font-semibold">{t("seller.withdrawalNet")}</span><span className="font-semibold text-success">{formatRupiah(netAmount)}</span></div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <FormField label={t("seller.bankName")} name="bank_name" error={formErrors.bank_name}>
                <Input id="bank_name" name="bank_name" value={form.bank_name} onChange={handleChange} placeholder="BCA, BNI, BRI, Mandiri, dll." required />
              </FormField>
              <FormField label={t("seller.bankAccount")} name="bank_account" error={formErrors.bank_account}>
                <Input id="bank_account" name="bank_account" value={form.bank_account} onChange={handleChange} placeholder="1234567890" type="text" inputMode="numeric" required />
              </FormField>
              <FormField label={t("seller.accountHolder")} name="account_holder" error={formErrors.account_holder}>
                <Input id="account_holder" name="account_holder" value={form.account_holder} onChange={handleChange} placeholder="Nama sesuai rekening" required />
              </FormField>
              <FormField label={t("seller.amount")} name="amount" error={formErrors.amount} hint={t("seller.amountHint", { min: formatRupiah(10000), max: formatRupiah(50000000) })}>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted">Rp</span>
                  <Input
                    id="amount"
                    name="amount"
                    value={form.amount}
                    onChange={handleChange}
                    placeholder={t("seller.amountPlaceholder")}
                    type="text"
                    inputMode="numeric"
                    className="pl-7"
                  />
                  <Calculator size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
                </div>
              </FormField>

              <div className="flex gap-3 pt-2">
                <Button type="button" variant="ghost" onClick={() => setShowModal(false)} className="flex-1">{t("common.cancel")}</Button>
                <Button type="submit" className="flex-1" disabled={submitting || !isValidAmount || netAmount <= 0}>
                  {submitting && <Spinner size={18} />}
                  {t("seller.requestWithdrawal")}
                </Button>
              </div>
            </form>

            {netAmount <= 0 && (
              <p className="text-xs text-danger text-center">{t("seller.amountTooSmall")}</p>
            )}
          </Card>
        </div>
      )}
    </div>
  );
};

export default Withdrawal;