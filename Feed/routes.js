import { Router } from "express";
import { findLatestReviews, toReviewJson } from "../Reviews/dao.js";
import { findNewestUsers, toPublicUser } from "../Users/dao.js";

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
