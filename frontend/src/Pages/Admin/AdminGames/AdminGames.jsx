import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import Button from "@/Components/Atoms/Button";
import Card from "@/Components/Atoms/Card";
import Heading from "@/Components/Atoms/Heading";
import ErrorState from "@/Components/Molecules/ErrorState";
import PageLoader from "@/Components/Molecules/PageLoader";
import Pagination from "@/Components/Molecules/Pagination";
import SearchBar from "@/Components/Molecules/SearchBar";
import GameAdminForm from "@/Components/Organisms/GameAdminForm";
import { useLanguage } from "@/Contexts/LanguageContext";
import { useToast } from "@/Contexts/ToastContext";
import useDebounce from "@/Hooks/useDebounce";
import useFetch from "@/Hooks/useFetch";
import { createGame, deleteGame, updateGame } from "@/Services/adminService";
import { getGames } from "@/Services/catalogService";
import { formatRupiah } from "@/Utils/format";

const AdminGames = () => {
  const { t, errorMessage } = useLanguage();
  const toast = useToast();

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null); // null = form tertutup, {} = tambah baru, game = ubah
  const debounced = useDebounce(search);

  const { data, loading, error, reload } = useFetch(
    () => getGames({ search: debounced, page, limit: 15, sort: "newest" }),
    [debounced, page]
  );

  const handleSave = async (formData) => {
    if (editing.id) await updateGame(editing.id, formData);
    else await createGame(formData);
    toast.success(t("common.saved"));
    setEditing(null);
    reload();
  };

  const handleDelete = async (game) => {
    if (!confirm(t("admin.confirmDeleteGame", { name: game.name }))) return;
    try {
      await deleteGame(game.id);
      toast.success(t("common.deleted"));
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Heading as="h1">{t("admin.menu.games")}</Heading>
        <Button onClick={() => setEditing({})}><Plus size={18} /> {t("admin.addGame")}</Button>
      </div>

      {editing && <GameAdminForm key={editing.id ?? "new"} game={editing.id ? editing : null} onSubmit={handleSave} onCancel={() => setEditing(null)} />}

      <SearchBar value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder={t("games.search")} className="max-w-md" />

      {error && <ErrorState error={error} onRetry={reload} />}
      {loading && !data && <PageLoader />}
      {data && (
        <>
          <Card className="overflow-x-auto p-0 sm:p-0">
            <table className="w-full text-left text-sm">
              <thead className="bg-night text-white">
                <tr>
                  <th className="px-4 py-3">{t("admin.gameName")}</th>
                  <th className="px-4 py-3">{t("filter.genre")}</th>
                  <th className="px-4 py-3">{t("game.released")}</th>
                  <th className="px-4 py-3">{t("game.refPrice")}</th>
                  <th className="px-4 py-3">{t("game.platforms")}</th>
                  <th className="px-4 py-3 text-right">{t("common.actions")}</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((game, index) => (
                  <tr key={game.id} className={index % 2 ? "bg-paper" : "bg-surface"}>
                    <td className="px-4 py-3 font-semibold">{game.name}</td>
                    <td className="px-4 py-3">{game.primary_genre}</td>
                    <td className="px-4 py-3">{game.release_year}</td>
                    <td className="px-4 py-3">{formatRupiah(game.reference_price)}</td>
                    <td className="px-4 py-3 text-xs">
                      {["pc", "console", "mobile"].filter((p) => game[`on_${p}`]).map((p) => t(`platform.${p}`)).join(", ")}
                    </td>
                    <td className="space-x-2 px-4 py-3 text-right whitespace-nowrap">
                      <Button size="sm" variant="secondary" onClick={() => { setEditing(game); window.scrollTo({ top: 0 }); }}><Pencil size={14} /> {t("common.edit")}</Button>
                      <Button size="sm" variant="danger" onClick={() => handleDelete(game)} aria-label={t("common.delete")}><Trash2 size={14} /></Button>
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

export default AdminGames;
