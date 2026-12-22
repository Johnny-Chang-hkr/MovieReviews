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
