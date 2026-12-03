import { useState } from "react";
import Badge from "@/Components/Atoms/Badge";
import Button from "@/Components/Atoms/Button";
import Card from "@/Components/Atoms/Card";
import Heading from "@/Components/Atoms/Heading";
import ErrorState from "@/Components/Molecules/ErrorState";
import PageLoader from "@/Components/Molecules/PageLoader";
import Pagination from "@/Components/Molecules/Pagination";
import SearchBar from "@/Components/Molecules/SearchBar";
import { useLanguage } from "@/Contexts/LanguageContext";
import { useToast } from "@/Contexts/ToastContext";
import useDebounce from "@/Hooks/useDebounce";
import useFetch from "@/Hooks/useFetch";
import { getUsers, setUserStatus } from "@/Services/adminService";
import { formatDate } from "@/Utils/format";

const AdminUsers = () => {
  const { t, lang, errorMessage } = useLanguage();
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const debounced = useDebounce(search);

  const { data, loading, error, reload } = useFetch(() => getUsers({ search: debounced, page, limit: 15 }), [debounced, page]);

  const handleToggle = async (user) => {
    const suspending = user.is_active;
    if (suspending && !confirm(t("admin.confirmSuspend", { name: user.name }))) return;
    try {
      await setUserStatus(user.id, !user.is_active);
      toast.success(t(suspending ? "admin.suspended" : "admin.activated"));
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <Heading as="h1">{t("admin.menu.users")}</Heading>
      <SearchBar value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder={t("admin.searchUsers")} className="max-w-md" />

      {error && <ErrorState error={error} onRetry={reload} />}
      {loading && !data && <PageLoader />}
      {data && (
        <>
          <Card className="overflow-x-auto p-0 sm:p-0">
            <table className="w-full text-left text-sm">
              <thead className="bg-night text-white">
                <tr>
                  <th className="px-4 py-3">{t("auth.name")}</th>
                  <th className="px-4 py-3">{t("admin.role")}</th>
                  <th className="px-4 py-3">{t("admin.store")}</th>
                  <th className="px-4 py-3">{t("admin.joined")}</th>
                  <th className="px-4 py-3">{t("common.status")}</th>
                  <th className="px-4 py-3 text-right">{t("common.actions")}</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((user, index) => (
                  <tr key={user.id} className={index % 2 ? "bg-paper" : "bg-surface"}>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{user.name}</p>
                      <p className="text-xs text-muted">{user.email}</p>
                    </td>
                    <td className="px-4 py-3"><Badge tone={user.role === "admin" ? "lemon" : "neutral"}>{user.role}</Badge></td>
                    <td className="px-4 py-3">{user.store_name ? `${user.store_name} (${user.listing_count})` : "-"}</td>
                    <td className="px-4 py-3">{formatDate(user.created_at, lang)}</td>
                    <td className="px-4 py-3">
                      <Badge tone={user.is_active ? "success" : "danger"}>{t(user.is_active ? "admin.active" : "admin.suspendedLabel")}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {user.role !== "admin" && (
                        <Button size="sm" variant={user.is_active ? "danger" : "secondary"} onClick={() => handleToggle(user)}>
                          {t(user.is_active ? "admin.suspend" : "admin.activate")}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <Pagination page={data.pagination.page} totalPages={data.pagination.total_pages} onChange={setPage} />
        </>
      )}
    </div>
  );
};

export default AdminUsers;
