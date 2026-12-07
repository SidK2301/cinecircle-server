import { Router } from "express";
import { requireUser } from "../middleware/auth.js";
import { isMovieId, MovieUnavailableError, upsertMovie } from "../Movies/dao.js";
import { findUserById } from "../Users/dao.js";
import { roles } from "../Users/schema.js";
import {
  createReview, deleteReview, findRatingStats, findReviewById, findReviewByUserAndMovie, findReviewsByMovie, findReviewsByUser,
  findReviewWithDetails, parseReviewInput, toReviewJson, updateReview
} from "./dao.js";

const INVALID_REVIEW = "Rate the movie with a whole number from 1 to 10 and write a review of 1–2000 characters.";
const noStore = (_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
};

// Mounted at /api/movies.
export const movieReviews = Router();
movieReviews.use(noStore);

const MAX_RATING_IDS = 50;

// GET /api/movies/ratings?ids=603,27205 -> { [movieId]: { average, count } }
movieReviews.get("/ratings", async (req, res) => {
  const { ids } = req.query;
  if (ids === undefined || ids === "") return res.json({});
  if (typeof ids !== "string") return res.status(400).json({ message: "Send ids as a comma-separated list." });
  const movieIds = [...new Set(ids.split(",").map((id) => id.trim()).filter(Boolean))];
  if (movieIds.length > MAX_RATING_IDS) {
    return res.status(400).json({ message: `Ask for at most ${MAX_RATING_IDS} movies at a time.` });
  }
  if (!movieIds.every(isMovieId)) return res.status(400).json({ message: "Enter valid movie IDs." });
  res.json(await findRatingStats(movieIds));
});

movieReviews.get("/:movieId/reviews", async (req, res) => {
  if (!isMovieId(req.params.movieId)) return res.status(400).json({ message: "Enter a valid movie ID." });
  const reviews = await findReviewsByMovie(req.params.movieId);
  res.json(reviews.map(toReviewJson));
});

movieReviews.post("/:movieId/reviews", requireUser, async (req, res) => {
  const { movieId } = req.params;
  if (!isMovieId(movieId)) return res.status(400).json({ message: "Enter a valid movie ID." });
  const fields = parseReviewInput(req.body);
  if (!fields) return res.status(400).json({ message: INVALID_REVIEW });
  if (await findReviewByUserAndMovie(req.user.id, movieId)) {
    return res.status(409).json({ message: "You have already reviewed this movie. Edit your review instead." });
  }

  let movie;
  try {
    movie = await upsertMovie(movieId);
  } catch (error) {
    if (error instanceof MovieUnavailableError) return res.status(503).json({ message: error.message });
    throw error;
  }
  if (!movie) return res.status(404).json({ message: "Movie not found." });

  let review;
  try {
    review = await createReview({ user: req.user.id, movie: movieId, ...fields });
  } catch (error) {
    // Two submissions at once: the unique index lets only one through.
    if (error.code === 11000) {
      return res.status(409).json({ message: "You have already reviewed this movie. Edit your review instead." });
    }
    throw error;
  }

  // The account may have been marked for deletion while this request ran.
  const author = await findUserById(req.user.id);
  if (author?.status !== "active") {
    await deleteReview(review.id);
    return res.status(401).json({ message: "Sign in to continue." });
  }
  res.status(201).json(toReviewJson(await findReviewWithDetails(review.id)));
});

// Mounted at /api/users, after the users router.
export const userReviews = Router();
userReviews.use(noStore);

userReviews.get("/:uid/reviews", async (req, res) => {
  const user = await findUserById(req.params.uid);
  if (user?.status !== "active") return res.status(404).json({ message: "Profile not found." });
  const reviews = await findReviewsByUser(req.params.uid);
  res.json(reviews.map(toReviewJson));
});

// Mounted at /api/reviews.
export const reviews = Router();
reviews.use(noStore);

async function requireAuthorOrAdmin(req, res, next) {
  const review = await findReviewById(req.params.rid);
  if (!review) return res.status(404).json({ message: "Review not found." });
  if (review.user !== req.user.id && req.user.role !== roles.admin) {
    return res.status(403).json({ message: "You can only change your own reviews." });
  }
  next();
}

reviews.put("/:rid", requireUser, requireAuthorOrAdmin, async (req, res) => {
  const changes = parseReviewInput(req.body, { partial: true });
  if (!changes) return res.status(400).json({ message: INVALID_REVIEW });
  const updated = await updateReview(req.params.rid, changes);
  if (!updated) return res.status(404).json({ message: "Review not found." });
  res.json(toReviewJson(await findReviewWithDetails(updated.id)));
});

reviews.delete("/:rid", requireUser, requireAuthorOrAdmin, async (req, res) => {
  await deleteReview(req.params.rid);
  res.status(204).end();
});
