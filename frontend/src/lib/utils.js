export const GENRE_SUGGESTIONS = [
  "action",
  "adventure",
  "animation",
  "comedy",
  "crime",
  "documentary",
  "drama",
  "fantasy",
  "horror",
  "mystery",
  "romance",
  "sci-fi",
  "thriller",
];

export const MAX_GENRES = 5;

export function formatDate(date) {
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

// Returns an error message for an invalid rating, or null when it is valid.
export function validateRating(rating) {
  const value = Number(rating);
  if (rating === "" || !Number.isFinite(value) || value < 1 || value > 10) {
    return "Rating must be a number between 1 and 10";
  }
  return null;
}

export function posterUrl(path, size = "w185") {
  return path ? `https://image.tmdb.org/t/p/${size}${path}` : null;
}

// Turns an API error into a user-facing message.
export function errorMessage(error, fallback) {
  const status = error.response?.status;
  if (status === 429) return "Too many requests! Please wait.";
  if (status === 401) return "Please log in again.";
  if (status === 403) return error.response.data?.message || "You can't do that.";
  if (status === 400) return error.response.data?.errors?.[0] || fallback;
  return fallback;
}
