import { Router } from "express";
import { findLatestReviews, toReviewJson } from "../Reviews/dao.js";
import { findNewestUsers, toPublicUser } from "../Users/dao.js";
import { findFollowing } from "../Follows/dao.js";
import { findReviewsForUsers } from "./dao.js";
import { requireUser } from "../middleware/auth.js";

export const feed = Router();

feed.get("/recent", async (req, res) => {
  const [reviews, users] = await Promise.all([
    findLatestReviews(10),
    findNewestUsers(10)
  ]);
  res.json({
    reviews: reviews.map(toReviewJson),
    newestMembers: users.map((user) => toPublicUser(user))
  });
});

feed.get("/me", requireUser, async (req, res) => {
  const following = await findFollowing(req.user.id);
  const followingIds = following.map((user) => user._id);
  const reviews = await findReviewsForUsers(followingIds, 10);
  res.json({ reviews: reviews.map(toReviewJson) });
});
