import { useState } from "react";
import { Loader2, CheckCircle, XCircle, Clock, AlertCircle, HelpCircle, Banknote, User, Building2 } from "lucide-react";
import Card from "@/Components/Atoms/Card";
import Heading from "@/Components/Atoms/Heading";
import Badge from "@/Components/Atoms/Badge";
import Button from "@/Components/Atoms/Button";
import Spinner from "@/Components/Atoms/Spinner";
import { useLanguage } from "@/Contexts/LanguageContext";
import useFetch from "@/Hooks/useFetch";
import { useToast } from "@/Contexts/ToastContext";
import { getAllWithdrawals, processWithdrawal } from "@/Services/adminService";
import { formatRupiah } from "@/Utils/format";

const STATUS_BADGES = {
  pending: { tone: "warning", icon: Clock, action: true },
  processing: { tone: "info", icon: Loader2, action: false },
  completed: { tone: "success", icon: CheckCircle, action: false },
  rejected: { tone: "danger", icon: XCircle, action: false },
  failed: { tone: "danger", icon: AlertCircle, action: false },
};

const Withdrawals = () => {
  const { t } = useLanguage();
  const toast = useToast();

  const [statusFilter, setStatusFilter] = useState("");
  const [processingId, setProcessingId] = useState(null);

  const { data, loading, error, reload } = useFetch(
    () => getAllWithdrawals(statusFilter || undefined),
    [statusFilter]
  );

  const handleProcess = async (id, action) => {
    setProcessingId(id);
    try {
      await processWithdrawal(id, action);
      toast.success(t(action === "approve" ? "admin.withdrawalApproved" : "admin.withdrawalRejected"));
      reload();
    } catch {
      toast.error(t("error.SERVER_ERROR"));
    } finally {
      setProcessingId(null);
    }
  };

  const StatusBadge = ({ status }) => {
    const config = STATUS_BADGES[status] || { tone: "default", icon: HelpCircle };
    const Icon = config.icon;
    return (
      <Badge tone={config.tone} className="gap-1">
        <Icon size={12} />
        {t(`admin.withdrawal${status.charAt(0).toUpperCase() + status.slice(1)}`)}
      </Badge>
    );
  };

  if (loading && !data) return <div className="flex justify-center py-12"><Spinner size={32} /></div>;
  if (error) return <div className="text-center py-12 text-muted">{t("error.SERVER_ERROR")}</div>;

  const withdrawals = data?.items ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Heading as="h1">{t("admin.withdrawals")}</Heading>
      </div>

      {/* Filter */}
      <Card className="p-4">
        <div className="flex flex-wrap gap-2">
          <label className="text-sm font-semibold text-ink-soft">{t("admin.withdrawalStatus")}</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-line rounded-lg px-3 py-2 text-sm bg-surface"
          >
            <option value="">{t("filter.any")}</option>
            <option value="pending">{t("seller.withdrawalPending")}</option>
            <option value="processing">{t("seller.withdrawalProcessing")}</option>
            <option value="completed">{t("seller.withdrawalCompleted")}</option>
            <option value="rejected">{t("seller.withdrawalRejected")}</option>
            <option value="failed">{t("seller.withdrawalFailed")}</option>
          </select>
        </div>
      </Card>

      {/* Table */}
      <Card>
        {withdrawals.length === 0 ? (
          <div className="text-center py-12">
            <Banknote size={48} className="mx-auto mb-3 opacity-50" />
            <p className="font-semibold text-muted">{t("admin.reviewEmpty")}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted border-b border-line">
                  <th className="pb-3 font-semibold">{t("common.date")}</th>
                  <th className="pb-3 font-semibold">{t("admin.seller")}</th>
                  <th className="pb-3 font-semibold">{t("admin.store")}</th>
                  <th className="pb-3 font-semibold">{t("seller.withdrawalAmount")}</th>
                  <th className="pb-3 font-semibold">{t("seller.withdrawalFee")}</th>
                  <th className="pb-3 font-semibold">{t("seller.withdrawalNet")}</th>
                  <th className="pb-3 font-semibold">{t("seller.bankName")}</th>
                  <th className="pb-3 font-semibold">{t("common.status")}</th>
                  <th className="pb-3 font-semibold">{t("admin.withdrawalAction")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {withdrawals.map((w) => (
                  <tr key={w.id} className="hover:bg-muted/30">
                    <td className="py-3 text-muted">{new Date(w.created_at).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</td>
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <User size={16} className="text-muted" />
                        <div>
                          <div className="font-medium">{w.owner_name}</div>
                          <div className="text-xs text-muted">{w.owner_email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <Building2 size={16} className="text-muted" />
                        <span>{w.store_name}</span>
                      </div>
                    </td>
                    <td className="py-3 font-semibold tabular-nums">{formatRupiah(w.amount)}</td>
                    <td className="py-3 text-muted tabular-nums">{formatRupiah(w.admin_fee)}</td>
                    <td className="py-3 font-semibold tabular-nums text-success">{formatRupiah(w.net_amount)}</td>
                    <td className="py-3">
                      <div className="font-medium">{w.bank_name}</div>
                      <div className="text-xs text-muted">{w.bank_account} • {w.account_holder}</div>
                    </td>
                    <td className="py-3"><StatusBadge status={w.status} /></td>
                    <td className="py-3">
                      {w.status === "pending" ? (
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="success"
                            onClick={() => handleProcess(w.id, "approve")}
                            disabled={processingId === w.id}
                          >
                            {processingId === w.id && <Spinner size={14} />}
                            <CheckCircle size={14} /> {t("admin.withdrawalApprove")}
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => handleProcess(w.id, "reject")}
                            disabled={processingId === w.id}
                          >
                            {processingId === w.id && <Spinner size={14} />}
                            <XCircle size={14} /> {t("admin.withdrawalReject")}
                          </Button>
                        </div>
                      ) : (
                        <span className="text-xs text-muted">{t("admin.withdrawalProcessed")}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};

export default Withdrawals;