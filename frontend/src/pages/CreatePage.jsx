import { ArrowLeftIcon, StarIcon, UserIcon } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { Link, Navigate, useNavigate } from "react-router";
import GenrePicker from "../components/GenrePicker";
import TmdbSearch from "../components/TmdbSearch";
import { useAuth } from "../hooks/useAuth";
import api from "../lib/axios";
import { errorMessage, posterUrl, validateRating } from "../lib/utils";

const CreatePage = () => {
  const { user } = useAuth();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [rating, setRating] = useState(9);
  const [opinion, setOpinion] = useState("");
  const [genres, setGenres] = useState([]);
  const [tmdb, setTmdb] = useState(null);
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  if (!user) return <Navigate to="/login" state={{ from: "/create" }} replace />;

  const handleTmdbSelect = (movie) => {
    setTitle(movie.title.slice(0, 150));
    if (movie.overview) setDescription(movie.overview.slice(0, 2000));
    setTmdb({ tmdbId: movie.tmdbId, posterPath: movie.posterPath, releaseYear: movie.releaseYear });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!title.trim() || !description.trim() || !opinion.trim()) {
      toast.error("Please fill in all fields");
      return;
    }

    const ratingError = validateRating(rating);
    if (ratingError) {
      toast.error(ratingError);
      return;
    }

    setLoading(true);
    try {
      await api.post("/movies", {
        title,
        description,
        rating: Number(rating),
        opinion,
        genres,
        ...(tmdb?.tmdbId && { tmdbId: tmdb.tmdbId }),
        ...(tmdb?.posterPath && { posterPath: tmdb.posterPath }),
        ...(tmdb?.releaseYear && { releaseYear: tmdb.releaseYear }),
      });

      toast.success("Movie review saved successfully!");
      navigate("/");
    } catch (error) {
      console.error("Error saving movie:", error);
      toast.error(
        error.response?.status === 429
          ? "Too many requests! Please wait."
          : errorMessage(error, "Failed to save movie review"),
        error.response?.status === 429 ? { icon: "💀" } : undefined,
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-base-200 min-h-[calc(100vh-5rem)]">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <Link to={"/"} className="btn btn-ghost mb-6">
            <ArrowLeftIcon className="size-5" />
            Back to Library
          </Link>

          <div className="card bg-base-100 shadow-xl">
            <div className="card-body">
              <h2 className="card-title text-2xl mb-1">Add Movie Review</h2>
              <p className="flex items-center gap-1 text-sm opacity-70 mb-4">
                <UserIcon className="size-4" /> Reviewing as {user.username}
              </p>

              <TmdbSearch onSelect={handleTmdbSelect} />

              {tmdb?.posterPath && (
                <div className="flex items-center gap-3 mb-4">
                  <img src={posterUrl(tmdb.posterPath, "w92")} alt="Selected movie poster" className="w-14 rounded" />
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setTmdb(null)}>
                    Remove poster
                  </button>
                </div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-4">
                  <div className="form-control mb-4">
                    <label className="label" htmlFor="title">
                      <span className="label-text font-bold">Movie Title</span>
                    </label>
                    <input
                      id="title"
                      type="text"
                      required
                      maxLength={150}
                      className="input input-bordered w-full"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                    />
                  </div>

                  <div className="form-control mb-4">
                    <label className="label" htmlFor="rating">
                      <span className="label-text font-bold">Rating (1-10)</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <StarIcon className="size-5 text-warning fill-warning" />
                      <input
                        id="rating"
                        type="number"
                        required
                        min="1"
                        max="10"
                        className="input input-bordered w-24"
                        value={rating}
                        onChange={(e) => setRating(e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                <div className="form-control mb-4">
                  <span className="label">
                    <span className="label-text font-bold">Genres</span>
                  </span>
                  <GenrePicker value={genres} onChange={setGenres} />
                </div>

                <div className="form-control mb-4">
                  <label className="label" htmlFor="description">
                    <span className="label-text font-bold">Plot Summary</span>
                  </label>
                  <textarea
                    id="description"
                    required
                    maxLength={2000}
                    className="textarea textarea-bordered h-24"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                <div className="form-control mb-6">
                  <label className="label" htmlFor="opinion">
                    <span className="label-text font-bold">Detailed Opinion</span>
                  </label>
                  <textarea
                    id="opinion"
                    required
                    maxLength={5000}
                    className="textarea textarea-bordered h-32 border-primary"
                    value={opinion}
                    onChange={(e) => setOpinion(e.target.value)}
                  />
                </div>

                <div className="card-actions justify-end">
                  <button type="submit" className="btn btn-primary px-8" disabled={loading}>
                    {loading ? "Processing..." : "Save Review"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreatePage;
