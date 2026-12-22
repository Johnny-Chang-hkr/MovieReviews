import { SearchIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import toast from "react-hot-toast";
import RateLimitedUI from "../components/RateLimitedUI";
import MovieCard from "../components/MovieCard";
import Pagination from "../components/Pagination";
import StatsPanel from "../components/StatsPanel";
import api from "../lib/axios";

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "rating_desc", label: "Highest rated" },
  { value: "rating_asc", label: "Lowest rated" },
];
const MIN_RATINGS = [5, 6, 7, 8, 9];

// Merges changes into the URL params; empty values and defaults are dropped.
function applyChanges(prev, changes) {
  const next = new URLSearchParams(prev);
  for (const [key, value] of Object.entries(changes)) {
    if (value === "" || value == null || (key === "sort" && value === "newest") || (key === "page" && value === 1)) {
      next.delete(key);
    } else {
      next.set(key, String(value));
    }
  }
  // any filter change goes back to the first page
  if (!("page" in changes)) next.delete("page");
  return next;
}

const HomePage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get("q") ?? "";
  const sort = searchParams.get("sort") ?? "newest";
  const genre = searchParams.get("genre") ?? "";
  const minRating = searchParams.get("minRating") ?? "";
  const page = Number(searchParams.get("page")) || 1;
  const queryString = searchParams.toString();

  const [searchText, setSearchText] = useState(q);
  const [result, setResult] = useState({ items: [], total: 0, totalPages: 1 });
  const [stats, setStats] = useState(null);
  const [isRateLimited, setIsRateLimited] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  const update = (changes) => setSearchParams((prev) => applyChanges(prev, changes));

  // wait for the user to stop typing before searching
  useEffect(() => {
    if (searchText.trim() === q) return;
    const timer = setTimeout(() => {
      setSearchParams((prev) => applyChanges(prev, { q: searchText.trim() }));
    }, 400);
    return () => clearTimeout(timer);
  }, [searchText, q, setSearchParams]);

  useEffect(() => {
    let ignore = false;
    const fetchMovies = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/movies?${queryString}`);
        if (ignore) return;
        setResult(res.data);
        setIsRateLimited(false);
        setHasError(false);
      } catch (error) {
        if (ignore) return;
        console.error("Error fetching movies", error);
        if (error.response?.status === 429) {
          setIsRateLimited(true);
        } else {
          setHasError(true);
          toast.error("Failed to load movies");
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };
    fetchMovies();
    return () => {
      ignore = true;
    };
  }, [queryString, reloadKey]);

  useEffect(() => {
    api
      .get("/movies/stats")
      .then((res) => setStats(res.data))
      .catch(() => {}); // stats are optional; the list reports errors itself
  }, [reloadKey]);

  const handleDeleted = () => {
    // deleting the last review on a page should not leave the user on an empty page
    if (result.items.length === 1 && page > 1) update({ page: page - 1 });
    setReloadKey((k) => k + 1);
  };

  const retry = () => {
    setHasError(false);
    setReloadKey((k) => k + 1);
  };

  const genreOptions = stats?.topGenres.map((g) => g.genre) ?? [];
  if (genre && !genreOptions.includes(genre)) genreOptions.push(genre);
  const hasFilters = Boolean(q || genre || minRating || sort !== "newest");

  const clearFilters = () => {
    setSearchText("");
    setSearchParams({});
  };

  return (
    <div className="min-h-screen">
      {isRateLimited && <RateLimitedUI />}

      <div className="max-w-7xl mx-auto p-4 mt-2">
        {stats && stats.total > 0 && <StatsPanel stats={stats} />}

        <div className="flex flex-col lg:flex-row gap-3 mb-6">
          <label className="input input-bordered flex items-center gap-2 flex-1">
            <SearchIcon className="size-4 opacity-60" />
            <input
              type="search"
              className="grow"
              placeholder="Search by title or reviewer"
              aria-label="Search reviews"
              maxLength={100}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
          </label>

          <select
            className="select select-bordered"
            aria-label="Sort reviews"
            value={sort}
            onChange={(e) => update({ sort: e.target.value })}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <select
            className="select select-bordered"
            aria-label="Minimum rating"
            value={minRating}
            onChange={(e) => update({ minRating: e.target.value })}
          >
            <option value="">Any rating</option>
            {MIN_RATINGS.map((rating) => (
              <option key={rating} value={rating}>
                {rating}+ stars
              </option>
            ))}
          </select>

          {genreOptions.length > 0 && (
            <select
              className="select select-bordered capitalize"
              aria-label="Filter by genre"
              value={genre}
              onChange={(e) => update({ genre: e.target.value })}
            >
              <option value="">All genres</option>
              {genreOptions.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          )}

          {hasFilters && (
            <button className="btn btn-ghost" onClick={clearFilters}>
              Clear
            </button>
          )}
        </div>

        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="skeleton h-48 w-full" />
            ))}
          </div>
        )}

        {hasError && !loading && (
          <div className="text-center py-10">
            <p className="mb-4">Something went wrong while loading the reviews.</p>
            <button className="btn btn-primary" onClick={retry}>
              Try again
            </button>
          </div>
        )}

        {!loading && !hasError && !isRateLimited && result.items.length === 0 && (
          <div className="text-center py-16">
            {hasFilters ? (
              <>
                <h2 className="text-2xl font-bold mb-2">No matching reviews</h2>
                <p className="opacity-70 mb-6">Try a different search or clear the filters.</p>
                <button className="btn btn-primary" onClick={clearFilters}>
                  Clear filters
                </button>
              </>
            ) : (
              <>
                <h2 className="text-2xl font-bold mb-2">No reviews yet</h2>
                <p className="opacity-70 mb-6">Be the first to review a movie.</p>
                <Link to="/create" className="btn btn-primary">
                  Write a review
                </Link>
              </>
            )}
          </div>
        )}

        {!loading && result.items.length > 0 && !isRateLimited && (
          <>
            <p className="text-sm opacity-60 mb-3">
              {result.total} {result.total === 1 ? "review" : "reviews"}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {result.items.map((movie) => (
                <MovieCard key={movie._id} movie={movie} onDeleted={handleDeleted} />
              ))}
            </div>
            <Pagination
              page={result.page}
              totalPages={result.totalPages}
              onPageChange={(next) => {
                update({ page: next });
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          </>
        )}
      </div>
    </div>
  );
};

export default HomePage;
