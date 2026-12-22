import { SearchIcon } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import api from "../lib/axios";
import { posterUrl } from "../lib/utils";

const TmdbSearch = ({ onSelect }) => {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);

  const search = async () => {
    if (!query.trim()) return;
    setSearching(true);
    try {
      const res = await api.get("/tmdb/search", { params: { query: query.trim() } });
      setResults(res.data);
      setSearched(true);
    } catch (error) {
      if (error.response?.status === 503) toast.error("Movie lookup isn't configured on this server");
      else if (error.response?.status === 429) toast.error("Too many requests! Please wait.");
      else toast.error("Movie lookup failed");
    } finally {
      setSearching(false);
    }
  };

  const choose = (movie) => {
    onSelect(movie);
    setResults([]);
    setSearched(false);
    setQuery("");
  };

  return (
    <div className="mb-6">
      <label className="label" htmlFor="tmdb-query">
        <span className="label-text font-bold">Find a movie (optional)</span>
      </label>
      <div className="flex gap-2">
        <input
          id="tmdb-query"
          type="text"
          className="input input-bordered flex-1"
          placeholder="Search The Movie Database to fill in the details"
          maxLength={100}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              search();
            }
          }}
        />
        <button type="button" className="btn btn-outline" onClick={search} disabled={searching || !query.trim()}>
          <SearchIcon className="size-4" />
          {searching ? "Searching..." : "Search"}
        </button>
      </div>

      {searched && results.length === 0 && <p className="text-sm opacity-70 mt-2">No movies found.</p>}

      {results.length > 0 && (
        <ul className="menu bg-base-200 rounded-box mt-2 max-h-80 overflow-y-auto flex-nowrap">
          {results.map((movie) => (
            <li key={movie.tmdbId}>
              <button type="button" className="flex items-center gap-3" onClick={() => choose(movie)}>
                {movie.posterPath ? (
                  <img src={posterUrl(movie.posterPath, "w92")} alt="" className="w-10 rounded" />
                ) : (
                  <div className="w-10 h-15 bg-base-300 rounded" />
                )}
                <span className="text-left">
                  <span className="font-semibold">{movie.title}</span>
                  {movie.releaseYear && <span className="opacity-60"> ({movie.releaseYear})</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default TmdbSearch;
