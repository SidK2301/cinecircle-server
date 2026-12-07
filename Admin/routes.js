import { Router } from "express";
import { requireRole, requireUser } from "../middleware/auth.js";
import { findAllReviews, toAdminReviewJson } from "../Reviews/dao.js";
import { findUserById } from "../Users/dao.js";
import { roles } from "../Users/schema.js";
import { changeUserRole, deleteUser, listUsers, toAdminUser } from "./dao.js";

export const admin = Router();

admin.use((_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
}, requireUser, requireRole(roles.admin));

admin.get("/users", async (_req, res) => {
  res.json(await listUsers());
});

admin.put("/users/:uid/role", async (req, res) => {
  const { role } = req.body ?? {};
  if (role !== roles.member && role !== roles.curator) {
    return res.status(400).json({ message: "Choose Member or Curator." });
  }
  const user = await findUserById(req.params.uid);
  if (!user) return res.status(404).json({ message: "User not found." });
  if (user.role === roles.admin) return res.status(403).json({ message: "Admin roles cannot be changed." });
  if (user.status !== "active") return res.status(409).json({ message: "This account is being deleted." });
  if (user.role === role) return res.json(toAdminUser(user));

  const updated = await changeUserRole(user, role);
  if (!updated) return res.status(409).json({ message: "This account changed. Refresh and try again." });
  res.json(toAdminUser(updated));
});

// The newest 200 reviews from every account, including ones being deleted, for moderation.
admin.get("/reviews", async (_req, res) => {
  const reviews = await findAllReviews(200);
  res.json(reviews.map(toAdminReviewJson));
});

admin.delete("/users/:uid", async (req, res) => {
  if (req.params.uid === req.user.id) {
    return res.status(403).json({ message: "You cannot delete your own admin account." });
  }
  await deleteUser(req.params.uid);
  res.status(204).end();
});
