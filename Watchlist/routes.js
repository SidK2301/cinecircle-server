import { Router } from "express";
import { requireRole, requireUser } from "../middleware/auth.js";
import { isMovieId, MovieUnavailableError, upsertMovie } from "../Movies/dao.js";
import { findUserById } from "../Users/dao.js";
import { roles } from "../Users/schema.js";
import { addToWatchlist, findWatchlistByUser, findWatchlistItem, removeFromWatchlist, toWatchlistItemJson } from "./dao.js";

// Mounted at /api/users, after the users router.
export const watchlist = Router();
watchlist.use("/:uid/watchlist", (_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

// Only the owner can change a watchlist, and only Members and Curators keep one.
const requireOwnWatchlist = [requireUser, requireRole(roles.member, roles.curator), (req, res, next) => {
  if (req.user.id !== req.params.uid) return res.status(403).json({ message: "You can only change your own watchlist." });
  next();
}];

watchlist.get("/:uid/watchlist", async (req, res) => {
  const user = await findUserById(req.params.uid);
  if (user?.status !== "active") return res.status(404).json({ message: "Profile not found." });
  const items = await findWatchlistByUser(req.params.uid);
  res.json(items.map(toWatchlistItemJson));
});

watchlist.post("/:uid/watchlist", ...requireOwnWatchlist, async (req, res) => {
  const { movieId } = req.body ?? {};
  if (!isMovieId(movieId)) return res.status(400).json({ message: "Enter a valid movie ID." });

  let movie;
  try {
    movie = await upsertMovie(movieId);
  } catch (error) {
    if (error instanceof MovieUnavailableError) return res.status(503).json({ message: error.message });
    throw error;
  }
  if (!movie) return res.status(404).json({ message: "Movie not found." });

  const { created } = await addToWatchlist(req.user.id, movieId);
  // The account may have been marked for deletion while this request ran.
  const owner = await findUserById(req.user.id);
  if (owner?.status !== "active") {
    await removeFromWatchlist(req.user.id, movieId);
    return res.status(401).json({ message: "Sign in to continue." });
  }
  res.status(created ? 201 : 200).json(toWatchlistItemJson(await findWatchlistItem(req.user.id, movieId)));
});

watchlist.delete("/:uid/watchlist/:movieId", ...requireOwnWatchlist, async (req, res) => {
  if (!isMovieId(req.params.movieId)) return res.status(400).json({ message: "Enter a valid movie ID." });
  await removeFromWatchlist(req.user.id, req.params.movieId);
  res.status(204).end();
});
