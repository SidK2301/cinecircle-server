import { Movie } from "./model.js";
import { fetchTmdbMovie } from "./tmdb.js";

const TMDB_ID = /^\d{1,10}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const PATH = /^\/[\w.-]{1,190}$/;
const REFRESH_AFTER_MS = 7 * 24 * 60 * 60 * 1000;

export const isMovieId = (id) => typeof id === "string" && TMDB_ID.test(id);

/**
 * Checks an optional movie snapshot sent by the client: { title?, posterPath?, releaseDate?, genres? }.
 * Only the fields present are returned, so a partial snapshot never blanks stored fields.
 * Returns { _id, ...fields }, or null if the ID or any present field is invalid.
 */
export function parseMovieInput(movieId, input) {
  if (!isMovieId(movieId)) return null;
  if (input === undefined || input === null) return { _id: movieId };
  if (typeof input !== "object" || Array.isArray(input)) return null;
  const fields = {};
  if (input.title !== undefined) {
    if (typeof input.title !== "string" || !input.title.trim() || input.title.length > 300) return null;
    fields.title = input.title.trim();
  }
  if (input.posterPath !== undefined) {
    if (input.posterPath !== null && (typeof input.posterPath !== "string" || !PATH.test(input.posterPath))) return null;
    fields.posterPath = input.posterPath;
  }
  if (input.releaseDate !== undefined) {
    if (input.releaseDate === null || input.releaseDate === "") fields.releaseDate = null;
    else if (typeof input.releaseDate === "string" && DATE.test(input.releaseDate)) fields.releaseDate = input.releaseDate;
    else return null;
  }
  if (input.genres !== undefined) {
    if (!Array.isArray(input.genres) || input.genres.length > 20
      || !input.genres.every((genre) => typeof genre === "string" && genre.length > 0 && genre.length <= 50)) return null;
    fields.genres = input.genres;
  }
  return { _id: movieId, ...fields };
}

const upsertOptions = { upsert: true, returnDocument: "after", runValidators: true, setDefaultsOnInsert: true };

/**
 * Makes sure the movie is stored, using TMDB as the source of truth. Call it whenever a user
 * reviews, saves or lists a movie, passing the result of parseMovieInput.
 * - Stored TMDB data less than a week old is returned as is.
 * - Otherwise the server fetches the movie from TMDB and stores those fields.
 * - If TMDB is unreachable, a stored movie is kept unchanged; the client snapshot is used only to
 *   create a movie that is not stored yet, and never overwrites one.
 * Returns the movie, or null when TMDB says the movie does not exist, or when it cannot be verified
 * and the snapshot has no title to create it from.
 */
export async function upsertMovie({ _id, ...snapshot }) {
  // Upserts skip schema validation of _id, so check it here.
  if (!isMovieId(_id)) throw new Error(`Invalid movie ID: ${_id}`);

  const existing = await Movie.findById(_id);
  if (existing?.source === "tmdb" && Date.now() - existing.updatedAt.getTime() < REFRESH_AFTER_MS) return existing;

  const tmdb = await fetchTmdbMovie(_id);
  if (tmdb.notFound) return null;
  if (tmdb.movie) return Movie.findOneAndUpdate({ _id }, { $set: { ...tmdb.movie, source: "tmdb" } }, upsertOptions);

  if (existing) return existing;
  if (!snapshot.title) return null;
  return Movie.findOneAndUpdate({ _id }, { $setOnInsert: { ...snapshot, source: "client" } }, upsertOptions);
}

export const findMovieById = (id) => Movie.findById(id);
export const findMoviesByIds = (ids) => Movie.find({ _id: { $in: ids } });

export function toMovieSummary(movie) {
  const { _id, title, posterPath, releaseDate, genres } = movie;
  return { _id, title, posterPath, releaseDate, genres };
}
