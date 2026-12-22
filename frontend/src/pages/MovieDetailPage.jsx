import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router";
import { ArrowLeftIcon, StarIcon, UserIcon, Quote, CalendarIcon, Loader2, SaveIcon, Edit3Icon, XIcon } from "lucide-react";
import toast from "react-hot-toast";
import GenrePicker from "../components/GenrePicker";
import { useAuth } from "../hooks/useAuth";
import { errorMessage, formatDate, posterUrl, validateRating } from "../lib/utils";
import api from "../lib/axios";

const MovieDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editRating, setEditRating] = useState(0);
  const [editOpinion, setEditOpinion] = useState("");
  const [editGenres, setEditGenres] = useState([]);

  const resetEditForm = (data) => {
    setEditTitle(data.title);
    setEditDescription(data.description);
    setEditRating(data.rating);
    setEditOpinion(data.opinion);
    setEditGenres(data.genres ?? []);
  };

  useEffect(() => {
    const fetchMovieData = async () => {
      try {
        setLoading(true);
        setLoadError(false);
        const response = await api.get(`/movies/${id}`);
        setMovie(response.data);
        resetEditForm(response.data);
      } catch (error) {
        console.error("Error fetching movie:", error);
        const status = error.response?.status;
        if (status === 404 || status === 400) {
          toast.error("Could not find that movie review.");
          navigate("/");
        } else {
          toast.error(errorMessage(error, "Failed to load the review."));
          setLoadError(true);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchMovieData();
  }, [id, navigate]);

  const isOwner = Boolean(user) && movie?.owner === user.id;

  const handleCancel = () => {
    resetEditForm(movie);
    setIsEditing(false);
  };

  const handleUpdate = async () => {
    if (!editTitle.trim() || !editDescription.trim() || !editOpinion.trim()) {
      toast.error("Please fill in all fields");
      return;
    }
    const ratingError = validateRating(editRating);
    if (ratingError) {
      toast.error(ratingError);
      return;
    }

    setSaving(true);
    try {
      const updatedMovie = {
        title: editTitle.trim(),
        description: editDescription.trim(),
        rating: Number(editRating),
        opinion: editOpinion.trim(),
        genres: editGenres,
      };

      await api.put(`/movies/${id}`, updatedMovie);

      toast.success("Changes saved successfully!");
      setMovie({ ...movie, ...updatedMovie });
      setIsEditing(false);
    } catch (error) {
      console.error("Update failed:", error);
      toast.error(errorMessage(error, "Failed to save changes."));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="size-10 animate-spin text-primary" />
      </div>
    );
  }

  if (loadError || !movie) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4">
        <p>Couldn&apos;t load this review.</p>
        <Link to="/" className="btn btn-primary">
          Back to Library
        </Link>
      </div>
    );
  }

  const poster = posterUrl(movie.posterPath, "w342");

  return (
    <div className="bg-base-200 py-8 min-h-[calc(100vh-5rem)]">
      <div className="container mx-auto px-4 text-left">
        <div className="max-w-4xl mx-auto">

          <div className="flex justify-between items-center mb-6">
            <Link to="/" className="btn btn-ghost gap-2">
              <ArrowLeftIcon className="size-5" /> Back
            </Link>

            {isOwner &&
              (!isEditing ? (
                <button onClick={() => setIsEditing(true)} className="btn btn-outline btn-primary gap-2">
                  <Edit3Icon className="size-4" /> Edit Review
                </button>
              ) : (
                <div className="flex gap-2">
                  <button onClick={handleCancel} className="btn btn-ghost text-error" disabled={saving}>
                    <XIcon className="size-4" /> Cancel
                  </button>
                  <button onClick={handleUpdate} className="btn btn-primary gap-2" disabled={saving}>
                    <SaveIcon className="size-4" /> {saving ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              ))}
          </div>

          <div className="card bg-base-100 shadow-2xl overflow-hidden">
            <div className="bg-primary p-8 text-primary-content">
              <div className="flex justify-between items-start gap-4">
                {poster && (
                  <img
                    src={poster}
                    alt={`Poster of ${movie.title}`}
                    className="w-28 sm:w-36 rounded-lg shadow-lg shrink-0"
                  />
                )}

                <div className="flex-1">
                  {isEditing ? (
                    <input
                      aria-label="Movie title"
                      maxLength={150}
                      className="input input-bordered w-full text-2xl font-bold text-base-content"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                    />
                  ) : (
                    <h1 className="text-3xl sm:text-4xl font-black mb-2 break-words">
                      {movie.title}
                      {movie.releaseYear && <span className="text-xl font-normal opacity-80"> ({movie.releaseYear})</span>}
                    </h1>
                  )}
                  <div className="flex flex-wrap items-center gap-4 mt-2 opacity-90">
                    <div className="flex items-center gap-1">
                      <UserIcon className="size-4" />
                      <span>Reviewed by {movie.name}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <CalendarIcon className="size-4" />
                      <span>{formatDate(movie.createdAt)}</span>
                    </div>
                  </div>

                  {!isEditing && movie.genres?.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-4">
                      {movie.genres.map((genre) => (
                        <span key={genre} className="badge badge-outline capitalize">
                          {genre}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="badge badge-secondary badge-lg p-6 gap-2 text-xl font-bold shadow-lg">
                  <StarIcon className="size-6 fill-current" />
                  {isEditing ? (
                    <input
                      aria-label="Rating"
                      type="number"
                      min="1"
                      max="10"
                      className="w-16 bg-transparent text-center border-b-2 border-secondary-content focus:outline-none"
                      value={editRating}
                      onChange={(e) => setEditRating(e.target.value)}
                    />
                  ) : movie.rating}
                </div>
              </div>
            </div>

            <div className="card-body p-8 gap-8">
              {isEditing && (
                <section>
                  <h2 className="text-sm uppercase tracking-widest font-bold text-primary mb-3">Genres</h2>
                  <GenrePicker value={editGenres} onChange={setEditGenres} />
                </section>
              )}

              <section>
                <h2 className="text-sm uppercase tracking-widest font-bold text-primary mb-3">Synopsis</h2>
                {isEditing ? (
                  <textarea
                    aria-label="Synopsis"
                    maxLength={2000}
                    className="textarea textarea-bordered w-full h-32 text-base-content"
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                  />
                ) : (
                  <p className="text-lg leading-relaxed text-base-content/80">{movie.description}</p>
                )}
              </section>

              <div className="divider"></div>

              <section>
                <h2 className="text-sm uppercase tracking-widest font-bold text-primary mb-4">Review Detail</h2>
                {isEditing ? (
                  <textarea
                    aria-label="Review detail"
                    maxLength={5000}
                    className="textarea textarea-bordered border-primary w-full h-32 text-base-content"
                    value={editOpinion}
                    onChange={(e) => setEditOpinion(e.target.value)}
                  />
                ) : (
                  <div className="relative p-6 bg-base-200 rounded-2xl italic text-xl text-base-content/90 border-l-4 border-primary">
                    <Quote className="size-8 text-primary opacity-20 absolute top-4 right-4" />
                    <p>&quot;{movie.opinion}&quot;</p>
                  </div>
                )}
              </section>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MovieDetailPage;
