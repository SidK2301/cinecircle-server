import { Router } from "express";
import { findUserById } from "../Users/dao.js";
import { requireUser } from "../middleware/auth.js";
import { addFollow, findFollowers, findFollowing, removeFollow } from "./dao.js";

export const follows = Router();

async function requirePublicProfile(req, res, next) {
  const target = await findUserById(req.params.uid);
  if (target?.status !== "active") {
    return res.status(404).json({ message: "Profile not found." });
  }
  next();
}

follows.get("/:uid/followers", requirePublicProfile, async (req, res) => {
  res.json(await findFollowers(req.params.uid));
});

follows.get("/:uid/following", requirePublicProfile, async (req, res) => {
  res.json(await findFollowing(req.params.uid));
});

follows.post("/:uid/follow", requireUser, requirePublicProfile, async (req, res) => {
  const follower = req.user.id;
  const following = req.params.uid;
  if (follower === following) {
    return res.status(400).json({ message: "You cannot follow your own profile." });
  }
  await addFollow(follower, following);
  const [actor, target] = await Promise.all([findUserById(follower), findUserById(following)]);
  if (actor?.status !== "active" || target?.status !== "active") {
    await removeFollow(follower, following);
    if (actor?.status !== "active") return res.status(401).json({ message: "Sign in to continue." });
    return res.status(404).json({ message: "Profile not found." });
  }
  res.status(204).end();
});

follows.delete("/:uid/follow", requireUser, async (req, res) => {
  await removeFollow(req.user.id, req.params.uid);
  res.status(204).end();
});
