import { StarIcon } from "lucide-react";

const StatsPanel = ({ stats }) => {
  const maxCount = Math.max(...stats.distribution, 1);

  return (
    <section className="card bg-base-200 border border-base-content/5 mb-6" aria-label="Review statistics">
      <div className="card-body p-5 grid gap-6 md:grid-cols-3">
        <div className="flex gap-6 md:block">
          <div>
            <div className="text-sm opacity-60">Reviews</div>
            <div className="text-3xl font-bold">{stats.total}</div>
          </div>
          <div className="md:mt-4">
            <div className="text-sm opacity-60">Average rating</div>
            <div className="text-3xl font-bold flex items-center gap-1">
              <StarIcon className="size-6 fill-current text-warning" />
              {stats.averageRating}
            </div>
          </div>
        </div>

        <div>
          <div className="text-sm opacity-60 mb-2">Ratings</div>
          <div className="flex items-end gap-1 h-20">
            {stats.distribution.map((count, index) => (
              <div key={index} className="flex-1 flex flex-col items-center justify-end h-full" title={`${count} × ${index + 1}★`}>
                <div
                  className="w-full bg-primary rounded-t"
                  style={{ height: count ? `${Math.max((count / maxCount) * 100, 6)}%` : "2px", opacity: count ? 1 : 0.2 }}
                />
                <span className="text-[10px] opacity-60 mt-1">{index + 1}</span>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="text-sm opacity-60 mb-2">Top genres</div>
          {stats.topGenres.length === 0 ? (
            <p className="text-sm opacity-60">No genres yet</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {stats.topGenres.map(({ genre, count }) => (
                <span key={genre} className="badge badge-outline capitalize">
                  {genre} · {count}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default StatsPanel;
