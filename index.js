import "dotenv/config";
import cors from "cors";
import MongoStore from "connect-mongo";
import express from "express";
import session from "express-session";
import mongoose from "mongoose";
import { admin } from "./Admin/routes.js";
import { Follow } from "./Follows/model.js";
import { Review } from "./Reviews/model.js";
import { movieReviews, reviews, userReviews } from "./Reviews/routes.js";
import { WatchlistItem } from "./Watchlist/model.js";
import { watchlist } from "./Watchlist/routes.js";
import { User } from "./Users/model.js";
import { users } from "./Users/routes.js";
import { feed } from "./Feed/routes.js";
import { RecommendationList } from "./RecommendationLists/model.js";
import { recommendationLists, listsForMovie, listsForCurator } from "./RecommendationLists/routes.js";

const { DATABASE_CONNECTION_STRING, SESSION_SECRET, CLIENT_URL, NODE_ENV, PORT = 4000 } = process.env;
if (!DATABASE_CONNECTION_STRING || !SESSION_SECRET || !CLIENT_URL) {
  throw new Error("Set DATABASE_CONNECTION_STRING, SESSION_SECRET and CLIENT_URL before starting.");
}

await mongoose.connect(DATABASE_CONNECTION_STRING);
await Promise.all([User.init(), Follow.init(), Review.init(), RecommendationList.init(), WatchlistItem.init()]);

const app = express();
const production = NODE_ENV === "production";
if (production) app.set("trust proxy", 1);

app.use(cors({ origin: CLIENT_URL, credentials: true }));
app.use(express.json({ limit: "32kb" }));

app.get("/api/health", (_req, res) => {
  const readyState = mongoose.connection.readyState;
  res.status(readyState === 1 ? 200 : 503).json({ database: readyState === 1 ? "connected" : "unavailable", readyState });
});

app.use(session({
  name: "cinecircle.sid",
  secret: SESSION_SECRET,
  store: MongoStore.create({ mongoUrl: DATABASE_CONNECTION_STRING }),
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, secure: production, sameSite: "lax", maxAge: 7 * 24 * 60 * 60 * 1000 }
}));
app.use("/api/users", users);
app.use("/api/users", userReviews);
app.use("/api/users", watchlist);
app.get("/api/users/:uid/lists", listsForCurator);
app.use("/api/admin", admin);
app.use("/api/feed", feed);
app.use("/api/lists", recommendationLists);
app.use("/api/movies", movieReviews);
app.get("/api/movies/:movieId/lists", listsForMovie);
app.use("/api/reviews", reviews);
app.use((_req, res) => res.status(404).json({ message: "Route not found." }));
app.use((error, _req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.code === 11000) return res.status(400).json({ message: "That username is already taken." });
  if (error.name === "ValidationError" || error.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Check the submitted fields and try again." });
  }
  if (error.status === 413) return res.status(413).json({ message: "The submitted data is too large." });
  console.error(error.name);
  res.status(500).json({ message: "Something went wrong. Try again." });
});

app.listen(PORT, () => console.log(`CineCircle API listening on port ${PORT}`));
