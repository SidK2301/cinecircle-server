import { Movie } from "./model.js";

const TMDB_ID = /^\d{1,10}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const PATH = /^\/[\w.-]{1,190}$/;

export const isMovieId = (id) => typeof id === "string" && TMDB_ID.test(id);

/**
 * Checks a movie snapshot sent by the client (the server has no TMDB key).
 * Returns the clean fields, or null if anything is invalid.
 * Expected shape: { title, posterPath?, releaseDate?, genres? }; the ID comes from the URL.
 */
export function parseMovieInput(movieId, input) {
  if (!isMovieId(movieId) || !input || typeof input !== "object") return null;
  const { title, posterPath = null, releaseDate = null, genres = [] } = input;
  if (typeof title !== "string" || !title.trim() || title.length > 300) return null;
  if (posterPath !== null && (typeof posterPath !== "string" || !PATH.test(posterPath))) return null;
  if (releaseDate !== null && releaseDate !== "" && (typeof releaseDate !== "string" || !DATE.test(releaseDate))) return null;
  if (!Array.isArray(genres) || genres.length > 20
    || !genres.every((genre) => typeof genre === "string" && genre.length > 0 && genre.length <= 50)) return null;
  return { _id: movieId, title: title.trim(), posterPath, releaseDate: releaseDate || null, genres };
}

/** Creates the movie the first time it is reviewed, saved or listed; refreshes its fields after that. */
export function upsertMovie({ _id, ...fields }) {
  // Upserts skip schema validation of _id, so check it here.
  if (!isMovieId(_id)) throw new Error(`Invalid movie ID: ${_id}`);
  return Movie.findOneAndUpdate(
    { _id },
    { $set: fields },
    { upsert: true, returnDocument: "after", runValidators: true, setDefaultsOnInsert: true }
  );
}

export const findMovieById = (id) => Movie.findById(id);
export const findMoviesByIds = (ids) => Movie.find({ _id: { $in: ids } });

export function toMovieSummary(movie) {
  const { _id, title, posterPath, releaseDate, genres } = movie;
  return { _id, title, posterPath, releaseDate, genres };
}
