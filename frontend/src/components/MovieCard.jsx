import { Star, User, Quote, Trash2Icon } from "lucide-react";
import { useNavigate } from "react-router";
import toast from "react-hot-toast";
import { errorMessage, formatDate, posterUrl } from "../lib/utils";
import { useAuth } from "../hooks/useAuth";
import api from "../lib/axios";

const MovieCard = ({ movie, onDeleted }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isOwner = Boolean(user) && movie.owner === user.id;
  const poster = posterUrl(movie.posterPath);

  const handleDelete = async (e) => {
    // keep the click from opening the detail page
    e.stopPropagation();
    e.preventDefault();

    if (!window.confirm("Are you sure you want to delete this review?")) return;

    try {
      await api.delete(`/movies/${movie._id}`);
      toast.success("Review deleted successfully");
      onDeleted(movie._id);
    } catch (error) {
      console.log("Failed to delete the movie", error);
      toast.error(errorMessage(error, "Failed to delete review"));
    }
  };

  return (
    <div
      onClick={() => navigate(`/movie/${movie._id}`)}
      className="card bg-base-200 shadow-xl border border-base-content/5 cursor-pointer hover:border-primary/40 hover:shadow-2xl transition-all duration-300 group"
    >
      <div className="card-body p-5">
        <div className="flex gap-4">
          {poster && (
            <img
              src={poster}
              alt={`Poster of ${movie.title}`}
              loading="lazy"
              className="w-20 h-30 object-cover rounded shrink-0 self-start"
            />
          )}

          <div className="flex-1 min-w-0">
            <div className="flex justify-between items-start gap-2">
              <h2 className="card-title text-xl font-bold text-base-content group-hover:text-primary transition-colors break-words">
                {movie.title}
                {movie.releaseYear && <span className="text-sm font-normal opacity-60">({movie.releaseYear})</span>}
              </h2>
              <div className="flex items-center gap-2">
                <div className="badge badge-primary font-bold gap-1">
                  <Star className="size-3 fill-current" />
                  {movie.rating}
                </div>

                {isOwner && (
                  <button
                    onClick={handleDelete}
                    aria-label={`Delete review of ${movie.title}`}
                    className="btn btn-ghost btn-xs btn-square text-error hover:bg-error/20"
                  >
                    <Trash2Icon className="size-5" />
                  </button>
                )}
              </div>
            </div>

            {movie.genres?.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {movie.genres.map((genre) => (
                  <span key={genre} className="badge badge-outline badge-sm capitalize">
                    {genre}
                  </span>
                ))}
              </div>
            )}

            <p className="text-sm opacity-70 line-clamp-2 mt-2">{movie.description}</p>
          </div>
        </div>

        <div className="divider my-2"></div>

        <div className="flex gap-2">
          <Quote className="size-5 text-primary opacity-50 shrink-0" />
          <p className="italic text-sm text-base-content/90 line-clamp-3">{movie.opinion}</p>
        </div>

        <div className="flex items-center justify-between mt-4">
          <div className="flex items-center gap-2 text-xs opacity-60">
            <User className="size-4" />
            <span>{movie.name}</span>
          </div>
          <span className="text-xs text-base-content/60">{formatDate(movie.createdAt)}</span>
        </div>
      </div>
    </div>
  );
};

export default MovieCard;
