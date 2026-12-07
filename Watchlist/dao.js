import { toMovieSummary } from "../Movies/dao.js";
import { WatchlistItem } from "./model.js";

const movieSummary = { path: "movie", select: "title posterPath releaseDate genres" };

/** Adds the movie to the user's watchlist. Returns { item, created }; adding twice is not an error. */
export async function addToWatchlist(user, movie) {
  const before = await WatchlistItem.findOne({ user, movie });
  if (before) return { item: before, created: false };
  try {
    return { item: await WatchlistItem.create({ user, movie }), created: true };
  } catch (error) {
    // Two adds at once: the unique index lets one through; return that one.
    if (error.code !== 11000) throw error;
    return { item: await WatchlistItem.findOne({ user, movie }), created: false };
  }
}

export const removeFromWatchlist = (user, movie) => WatchlistItem.deleteOne({ user, movie });
export const deleteWatchlistByUser = (uid) => WatchlistItem.deleteMany({ user: uid });

export const findWatchlistItem = (user, movie) => WatchlistItem.findOne({ user, movie }).populate(movieSummary);

/** The user's watchlist, newest first, with movie summaries. */
export async function findWatchlistByUser(uid) {
  const items = await WatchlistItem.find({ user: uid }).sort({ createdAt: -1, _id: 1 }).populate(movieSummary);
  return items.filter((item) => item.movie);
}

/** { movieId, movie, addedAt } */
export function toWatchlistItemJson(item) {
  const { movie, createdAt } = item;
  const movieId = typeof movie === "string" ? movie : movie?._id ?? null;
  return { movieId, movie: movie && typeof movie === "object" ? toMovieSummary(movie) : null, addedAt: createdAt };
}
