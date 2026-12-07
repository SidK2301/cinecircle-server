import { Review } from "../Reviews/model.js";
import { User } from "../Users/model.js";

const AUTHOR_FIELDS = "username role firstName lastName status";
const MOVIE_FIELDS = "title posterPath releaseDate genres";
const activeAuthor = { path: "user", select: AUTHOR_FIELDS, match: { status: "active" } };
const movieSummary = { path: "movie", select: MOVIE_FIELDS };

// Aggregation stages that keep only reviews whose author is active. Filtering in the database,
// before any $limit, keeps the limit accurate.
const activeAuthorStages = () => [
  {
    $lookup: {
      from: User.collection.name,
      let: { authorId: "$user" },
      pipeline: [{ $match: { $expr: { $eq: ["$_id", "$$authorId"] }, status: "active" } }, { $project: { _id: 1 } }],
      as: "activeAuthor"
    }
  },
  { $match: { "activeAuthor.0": { $exists: true } } },
  { $project: { activeAuthor: 0 } }
];

/** The newest reviews written by the given user IDs with an active author, with author and movie populated. */
export async function findReviewsForUsers(userIds, limit = 10) {
  if (!userIds.length) return [];
  const rows = await Review.aggregate([
    { $match: { user: { $in: userIds } } },
    { $sort: { createdAt: -1, _id: 1 } },
    ...activeAuthorStages(),
    { $limit: limit }
  ]);
  return Review.populate(rows.map((row) => Review.hydrate(row)), [activeAuthor, movieSummary]);
}
