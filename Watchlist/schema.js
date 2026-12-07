import { randomUUID } from "node:crypto";
import mongoose from "mongoose";

// Association between a user and a movie they want to watch.
export const watchlistItemSchema = new mongoose.Schema({
  _id: { type: String, default: randomUUID },
  user: { type: String, ref: "User", required: true, immutable: true },
  movie: { type: String, ref: "Movie", required: true, immutable: true }
}, { timestamps: { createdAt: true, updatedAt: false } });

watchlistItemSchema.index({ user: 1, movie: 1 }, { unique: true });
watchlistItemSchema.index({ user: 1, createdAt: -1 });
