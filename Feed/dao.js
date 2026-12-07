import { Review } from "../Reviews/model.js";

const AUTHOR_FIELDS = "username role firstName lastName status";
const MOVIE_FIELDS = "title posterPath releaseDate genres";
const activeAuthor = { path: "user", select: AUTHOR_FIELDS, match: { status: "active" } };
const movieSummary = { path: "movie", select: MOVIE_FIELDS };

const withActiveAuthors = (reviews) => reviews.filter((review) => review.user);

/** The newest reviews written by the given user IDs, with author and movie populated. */
export async function findReviewsForUsers(userIds, limit = 10) {
  if (!userIds.length) return [];
  const reviews = await Review.find({ user: { $in: userIds } })
    .sort({ createdAt: -1, _id: 1 })
    .limit(limit)
    .populate(activeAuthor)
    .populate(movieSummary);
  return withActiveAuthors(reviews);
}
