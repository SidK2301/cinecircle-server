import bcrypt from "bcryptjs";
import { Router } from "express";
import { follows } from "../Follows/routes.js";
import { demoUserIds } from "../seed/identities.js";
import { destroySession, requireUser } from "../middleware/auth.js";
import { createUser, findUserById, findUserByUsername, toPublicUser, toSessionUser, updateUser } from "./dao.js";
import { roles } from "./schema.js";

export const users = Router();

users.use((_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
users.use(follows);

async function startSession(req, userId) {
  await new Promise((resolve, reject) =>
    req.session.regenerate((error) => error ? reject(error) : resolve())
  );
  req.session.userId = userId;
  await new Promise((resolve, reject) =>
    req.session.save((error) => error ? reject(error) : resolve())
  );
}

users.post("/signup", async (req, res) => {
  const { username, password, role } = req.body ?? {};
  if (![roles.member, roles.curator].includes(role)) {
    return res.status(400).json({ message: "Choose Member or Curator." });
  }
  if (typeof username !== "string" || !/^[a-zA-Z0-9_]{3,32}$/.test(username)) {
    return res.status(400).json({ message: "Use 3–32 letters, numbers or underscores for your username." });
  }
  if (typeof password !== "string" || password.length < 8 || Buffer.byteLength(password) > 72) {
    return res.status(400).json({ message: "Use a password with at least 8 characters and at most 72 bytes." });
  }
  const normalizedUsername = username.toLowerCase();
  if (Object.hasOwn(demoUserIds, normalizedUsername)) {
    return res.status(400).json({ message: "That username is already taken." });
  }
  const user = await createUser({ username: normalizedUsername, password: await bcrypt.hash(password, 10), role });
  await startSession(req, user.id);
  res.status(201).json(toSessionUser(user));
});

users.post("/signin", async (req, res) => {
  const { username, password } = req.body ?? {};
  const user = typeof username === "string" && await findUserByUsername(username.trim().toLowerCase());
  if (!user || user.status !== "active" || typeof password !== "string" ||
    Buffer.byteLength(password) > 72 || !await bcrypt.compare(password, user.password)) {
    return res.status(401).json({ message: "Username or password is incorrect." });
  }
  await startSession(req, user.id);
  res.json(toSessionUser(user));
});

users.post("/signout", async (req, res) => {
  await destroySession(req);
  res.clearCookie("cinecircle.sid");
  res.status(204).end();
});

users.post("/profile", requireUser, (req, res) => {
  res.json(toSessionUser(req.user));
});

users.get("/:uid", async (req, res) => {
  const user = await findUserById(req.params.uid);
  if (!user || user.status !== "active") return res.status(404).json({ message: "Profile not found." });
  res.json(toPublicUser(user, req.session.userId));
});

users.put("/:uid", requireUser, async (req, res) => {
  if (req.user.id !== req.params.uid) return res.status(403).json({ message: "You can only edit your own profile." });
  const input = req.body;
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return res.status(400).json({ message: "Enter valid profile fields." });
  }
  for (const field of ["firstName", "lastName", "email", "phone", "specialty", "bio"]) {
    if (Object.hasOwn(input, field) && (typeof input[field] !== "string" || input[field].length > 1000)) {
      return res.status(400).json({ message: `Enter a valid value for ${field}.` });
    }
  }
  if (Object.hasOwn(input, "favoriteGenres") && (!Array.isArray(input.favoriteGenres) ||
    input.favoriteGenres.some((genre) => typeof genre !== "string"))) {
    return res.status(400).json({ message: "Favorite genres must be a list of genre names." });
  }
  const user = await updateUser(req.user, input);
  if (!user) return res.status(409).json({ message: "Your account changed. Refresh and try again." });
  res.json(toPublicUser(user, req.user.id));
});
