import { toMovieSummary } from "../Movies/dao.js";
import { toSessionUser } from "../Users/dao.js";
import { Review } from "./model.js";
import { RATING_MAX, RATING_MIN, TEXT_MAX } from "./schema.js";

const AUTHOR_FIELDS = "username role firstName lastName status";
const MOVIE_FIELDS = "title posterPath releaseDate genres";
const activeAuthor = { path: "user", select: AUTHOR_FIELDS, match: { status: "active" } };
const movieSummary = { path: "movie", select: MOVIE_FIELDS };

/**
 * Checks { rating, text } from a request body. With partial, either field may be left out (for edits).
 * Returns the clean fields, or null if anything is invalid.
 */
export function parseReviewInput(input, { partial = false } = {}) {
  if (!input || typeof input !== "object") return null;
  const fields = {};
  if (input.rating !== undefined || !partial) {
    const rating = input.rating;
    if (!Number.isInteger(rating) || rating < RATING_MIN || rating > RATING_MAX) return null;
    fields.rating = rating;
  }
  if (input.text !== undefined || !partial) {
    if (typeof input.text !== "string") return null;
    const text = input.text.trim();
    if (!text || text.length > TEXT_MAX) return null;
    fields.text = text;
  }
  return Object.keys(fields).length ? fields : null;
}

export const createReview = ({ user, movie, rating, text }) => Review.create({ user, movie, rating, text });
export const findReviewById = (rid) => Review.findById(rid);
export const findReviewByUserAndMovie = (user, movie) => Review.findOne({ user, movie });

export const updateReview = (rid, changes) =>
  Review.findByIdAndUpdate(rid, { $set: changes }, { returnDocument: "after", runValidators: true });

export const deleteReview = (rid) => Review.deleteOne({ _id: rid });
export const deleteReviewsByUser = (uid) => Review.deleteMany({ user: uid });

// Reviews whose author is missing or being deleted are left out of every list.
const withActiveAuthors = (reviews) => reviews.filter((review) => review.user);

export async function findReviewsByMovie(movieId) {
  const reviews = await Review.find({ movie: movieId }).sort({ createdAt: -1, _id: 1 }).populate(activeAuthor);
  return withActiveAuthors(reviews);
}

export const findReviewsByUser = (uid) =>
  Review.find({ user: uid }).sort({ createdAt: -1, _id: 1 }).populate(movieSummary);

export async function findLatestReviews(limit = 10) {
  // Over-fetch a little so reviews by deleted authors don't shrink the list.
  const reviews = await Review.find().sort({ createdAt: -1, _id: 1 }).limit(limit * 2)
    .populate(activeAuthor).populate(movieSummary);
  return withActiveAuthors(reviews).slice(0, limit);
}

export async function findAllReviews(limit = 200) {
  const reviews = await Review.find().sort({ createdAt: -1, _id: 1 }).limit(limit)
    .populate({ path: "user", select: AUTHOR_FIELDS }).populate(movieSummary);
  return reviews;
}

/** Returns { [movieId]: { average, count } } for the given movie IDs. Movies without reviews are left out. */
export async function findRatingStats(movieIds) {
  if (!movieIds.length) return {};
  const rows = await Review.aggregate([
    { $match: { movie: { $in: movieIds } } },
    { $group: { _id: "$movie", average: { $avg: "$rating" }, count: { $sum: 1 } } }
  ]);
  return Object.fromEntries(rows.map(({ _id, average, count }) =>
    [_id, { average: Math.round(average * 10) / 10, count }]));
}

/** The JSON shape every review route returns. author and movie appear only when populated. */
export function toReviewJson(review) {
  const { _id, rating, text, createdAt, updatedAt, user, movie } = review;
  const json = {
    _id, rating, text, createdAt, updatedAt,
    userId: typeof user === "string" ? user : user?._id ?? null,
    movieId: typeof movie === "string" ? movie : movie?._id ?? null
  };
  if (user && typeof user === "object") json.author = toSessionUser(user);
  if (movie && typeof movie === "object") json.movie = toMovieSummary(movie);
  return json;
}
