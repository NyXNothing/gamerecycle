import { useState } from "react";
import { X } from "lucide-react";
import SearchBar from "@/Components/Molecules/SearchBar";
import Spinner from "@/Components/Atoms/Spinner";
import useDebounce from "@/Hooks/useDebounce";
import useFetch from "@/Hooks/useFetch";
import { getGames } from "@/Services/catalogService";
import { useLanguage } from "@/Contexts/LanguageContext";

// Penjual memilih game dari katalog (cari berdasarkan judul).
const GamePicker = ({ selected, onSelect }) => {
  const { t } = useLanguage();
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search);

  const { data, loading } = useFetch(
    () => (debounced.length >= 2 ? getGames({ search: debounced, limit: 6 }) : Promise.resolve({ items: [] })),
    [debounced]
  );

  if (selected) {
    return (
      <div className="flex items-center justify-between rounded-lg border border-ink bg-lemon/30 px-3 py-2">
        <span className="font-semibold">
          {selected.name} <span className="text-sm font-normal text-muted">({selected.primary_genre})</span>
        </span>
        <button type="button" aria-label="Clear" onClick={() => onSelect(null)} className="cursor-pointer text-muted hover:text-ink">
          <X size={18} />
        </button>
      </div>
    );
  }

  return (
    <div>
      <SearchBar value={search} onChange={setSearch} placeholder={t("listing.searchGame")} />
      {loading && debounced.length >= 2 && <Spinner className="mx-auto mt-3 text-brand" />}
      {data?.items.length > 0 && (
        <ul className="mt-2 divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
          {data.items.map((game) => (
            <li key={game.id}>
              <button
                type="button"
                onClick={() => onSelect(game)}
                className="flex w-full cursor-pointer items-center justify-between px-3 py-2 text-left hover:bg-paper"
              >
                <span className="font-medium">{game.name}</span>
                <span className="text-xs text-muted">{game.primary_genre} · {game.release_year}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default GamePicker;
