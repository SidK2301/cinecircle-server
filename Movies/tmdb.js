// Server-side TMDB lookup, so stored movie details come from TMDB rather than from the client.
const TMDB_BASE = "https://api.themoviedb.org/3";
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIMEOUT_MS = 5000;

/**
 * Looks up a movie on TMDB.
 * Returns { movie } when found, { notFound: true } when TMDB has no such movie,
 * or { unavailable: true } when TMDB_API_KEY is not set or TMDB cannot be reached.
 */
export async function fetchTmdbMovie(movieId) {
  const key = process.env.TMDB_API_KEY;
  if (!key) return { unavailable: true };

  const url = new URL(`${TMDB_BASE}/movie/${movieId}`);
  const headers = { Accept: "application/json" };
  // Accept either a v4 read access token (a JWT) or a v3 API key.
  if (key.startsWith("eyJ")) headers.Authorization = `Bearer ${key}`;
  else url.searchParams.set("api_key", key);

  try {
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (response.status === 404) return { notFound: true };
    if (!response.ok) {
      console.error(`TMDB lookup failed with status ${response.status}`);
      return { unavailable: true };
    }
    const data = await response.json();
    return {
      movie: {
        title: String(data.title || data.original_title || "Untitled").slice(0, 300),
        posterPath: typeof data.poster_path === "string" ? data.poster_path : null,
        releaseDate: DATE.test(data.release_date ?? "") ? data.release_date : null,
        genres: (data.genres ?? []).map((genre) => genre?.name).filter((name) => typeof name === "string" && name).slice(0, 20)
      }
    };
  } catch {
    console.error("TMDB lookup failed: network error or timeout");
    return { unavailable: true };
  }
}
