import { useEffect, useState } from "react";
import { Link } from "react-router";
import toast from "react-hot-toast";
import Navbar from "../components/Navbar";
import RateLimitedUI from "../components/RateLimitedUI";
import MovieCard from "../components/MovieCard";
import api from "../lib/axios";

const HomePage = () => {
  const [isRateLimited, setIsRateLimited] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);

  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const fetchMovies = async () => {
      try {
        const res = await api.get("/movies");
        setMovies(res.data);
        setIsRateLimited(false);
      } catch (error) {
        console.error("Error fetching movies", error);
        if (error.response?.status === 429) {
          setIsRateLimited(true);
        } else {
          setHasError(true);
          toast.error("Failed to load movies");
        }
      } finally {
        setLoading(false);
      }
    };
    fetchMovies();
  }, [reloadKey]);

  const retry = () => {
    setLoading(true);
    setHasError(false);
    setReloadKey((k) => k + 1);
  };

  return (
    <div className="min-h-screen">
      <Navbar />
      {isRateLimited && <RateLimitedUI />}

      <div className="max-w-7xl mx-auto p-4 mt-6">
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

        {!loading && !hasError && !isRateLimited && movies.length === 0 && (
          <div className="text-center py-16">
            <h2 className="text-2xl font-bold mb-2">No reviews yet</h2>
            <p className="opacity-70 mb-6">Be the first to review a movie.</p>
            <Link to="/create" className="btn btn-primary">
              Write a review
            </Link>
          </div>
        )}

        {!loading && movies.length > 0 && !isRateLimited && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {movies.map((movie) => (
              <MovieCard key={movie._id} movie={movie} setMovies={setMovies} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default HomePage;
