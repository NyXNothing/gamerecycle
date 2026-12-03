import { useSearchParams } from "react-router-dom";
import { SearchX } from "lucide-react";
import Heading from "@/Components/Atoms/Heading";
import EmptyState from "@/Components/Molecules/EmptyState";
import ErrorState from "@/Components/Molecules/ErrorState";
import PageLoader from "@/Components/Molecules/PageLoader";
import Pagination from "@/Components/Molecules/Pagination";
import SearchBar from "@/Components/Molecules/SearchBar";
import GameCard from "@/Components/Organisms/GameCard";
import GameFilters from "@/Components/Organisms/GameFilters";
import { useLanguage } from "@/Contexts/LanguageContext";
import useDebounce from "@/Hooks/useDebounce";
import useFetch from "@/Hooks/useFetch";
import { getGameFilters, getGames } from "@/Services/catalogService";

const PAGE_SIZE = 12;

// Semua filter disimpan di URL (?genre=RPG&page=2), jadi hasilnya bisa dibagikan & tombol Back berfungsi.
const Games = () => {
  const { t } = useLanguage();
  const [params, setParams] = useSearchParams();

  const search = params.get("search") ?? "";
  const page = Number(params.get("page") ?? 1);
  const values = {
    genre: params.get("genre") ?? "",
    platform: params.get("platform") ?? "",
    min_rating: params.get("min_rating") ?? 0,
    max_price: params.get("max_price") ?? 0,
    sort: params.get("sort") ?? "popular",
  };

  const updateParams = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    if (!("page" in changes)) next.delete("page"); // filter berubah -> kembali ke halaman 1
    setParams(next, { replace: true });
  };

  // Menunggu pengguna selesai mengetik sebelum memanggil API.
  const debouncedSearch = useDebounce(search);

  const filters = useFetch(getGameFilters, []);
  const games = useFetch(
    () => getGames({ ...values, search: debouncedSearch, page, limit: PAGE_SIZE }),
    [debouncedSearch, page, values.genre, values.platform, values.min_rating, values.max_price, values.sort]
  );

  return (
    <div className="space-y-6">
      <Heading as="h1">{t("games.title")}</Heading>

      <SearchBar value={search} onChange={(value) => updateParams({ search: value })} placeholder={t("games.search")} className="max-w-xl" />
      <GameFilters genres={filters.data?.genres} values={values} onChange={updateParams} />

      {games.error && <ErrorState error={games.error} onRetry={games.reload} />}
      {games.loading && !games.data && <PageLoader />}

      {games.data && (
        <>
          <p className="text-sm text-muted">{t("games.found", { count: games.data.pagination.total })}</p>

          {games.data.items.length === 0 ? (
            <EmptyState icon={SearchX} title={t("games.emptyTitle")} text={t("games.emptyText")} />
          ) : (
            <div className={`grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 ${games.loading ? "opacity-60" : ""}`}>
              {games.data.items.map((game) => <GameCard key={game.id} game={game} />)}
            </div>
          )}

          <Pagination
            page={games.data.pagination.page}
            totalPages={games.data.pagination.total_pages}
            onChange={(next) => {
              updateParams({ page: next > 1 ? next : "" });
              window.scrollTo({ top: 0 });
            }}
          />
        </>
      )}
    </div>
  );
};

export default Games;
