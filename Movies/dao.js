import { Movie } from "./model.js";
import { fetchTmdbMovie } from "./tmdb.js";

const TMDB_ID = /^\d{1,10}$/;
const REFRESH_AFTER_MS = 7 * 24 * 60 * 60 * 1000;

export const isMovieId = (id) => typeof id === "string" && TMDB_ID.test(id);

/** Thrown when a movie is not stored yet and TMDB cannot be reached to verify it. Respond with 503. */
export class MovieUnavailableError extends Error {
  status = 503;
  constructor() {
    super("Movie details are unavailable right now. Try again later.");
    this.name = "MovieUnavailableError";
  }
}

/**
 * Makes sure the movie is stored, using only data the server fetched from TMDB.
 * Call it whenever a user reviews, saves or lists a movie.
 * - A stored movie less than a week old is returned as is; an older one is refreshed from TMDB.
 * - If TMDB is unreachable (or TMDB_API_KEY is missing), a stored movie is returned unchanged.
 * Returns the movie, or null when TMDB says the movie does not exist (respond with 404).
 * Throws MovieUnavailableError when the movie is not stored and TMDB is unreachable (respond with 503).
 */
export async function upsertMovie(movieId) {
  // Upserts skip schema validation of _id, so check it here.
  if (!isMovieId(movieId)) throw new Error(`Invalid movie ID: ${movieId}`);

  const existing = await Movie.findById(movieId);
  if (existing && Date.now() - existing.updatedAt.getTime() < REFRESH_AFTER_MS) return existing;

  const tmdb = await fetchTmdbMovie(movieId);
  if (tmdb.notFound) return null;
  if (tmdb.movie) {
    return Movie.findOneAndUpdate({ _id: movieId }, { $set: tmdb.movie },
      { upsert: true, returnDocument: "after", runValidators: true, setDefaultsOnInsert: true });
  }
  if (existing) return existing;
  throw new MovieUnavailableError();
}

export const findMovieById = (id) => Movie.findById(id);
export const findMoviesByIds = (ids) => Movie.find({ _id: { $in: ids } });

export function toMovieSummary(movie) {
  const { _id, title, posterPath, releaseDate, genres } = movie;
  return { _id, title, posterPath, releaseDate, genres };
}
