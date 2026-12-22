const TMDB_SEARCH_URL = "https://api.themoviedb.org/3/search/movie";

export async function searchTmdb(req, res) {
  const key = process.env.TMDB_API_KEY;
  if (!key) {
    return res.status(503).json({ message: "Movie lookup is not configured" });
  }

  const query = typeof req.query.query === "string" ? req.query.query.trim() : "";
  if (!query || query.length > 100) {
    return res.status(400).json({ message: "query must be 1-100 characters" });
  }

  try {
    const url = new URL(TMDB_SEARCH_URL);
    url.searchParams.set("query", query);
    url.searchParams.set("include_adult", "false");

    // v4 read-access tokens are long JWTs; v3 API keys are 32 characters
    const headers = { accept: "application/json" };
    if (key.length > 40) headers.Authorization = `Bearer ${key}`;
    else url.searchParams.set("api_key", key);

    const response = await fetch(url, { headers, signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error(`TMDB responded with ${response.status}`);

    const data = await response.json();
    const results = (data.results ?? []).slice(0, 8).map((movie) => ({
      tmdbId: movie.id,
      title: movie.title,
      overview: movie.overview ?? "",
      posterPath: movie.poster_path ?? null,
      releaseYear: movie.release_date ? Number(movie.release_date.slice(0, 4)) || null : null,
    }));

    res.json(results);
  } catch (error) {
    console.error("Error in searchTmdb controller", error);
    res.status(502).json({ message: "Movie lookup failed" });
  }
}
