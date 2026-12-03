import { Sparkles } from "lucide-react";
import GameCard from "@/Components/Organisms/GameCard";
import PageLoader from "@/Components/Molecules/PageLoader";
import Heading from "@/Components/Atoms/Heading";

// Satu bagian rekomendasi: judul + deretan GameCard.
const RecommendationRow = ({ title, subtitle, items, loading }) => {
  return (
    <section>
      <div className="mb-4">
        <Heading as="h2" className="flex items-center gap-2">
          <Sparkles size={22} className="text-brand" /> {title}
        </Heading>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>

      {loading ? (
        <PageLoader />
      ) : (
        // Dibuat seperti rak game: bisa digeser ke samping.
        <div className="-mx-4 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 pb-4">
          {items.map((game) => (
            <div key={game.id} className="w-40 shrink-0 snap-start sm:w-44">
              <GameCard game={game} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export default RecommendationRow;
