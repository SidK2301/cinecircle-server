import { randomUUID } from "node:crypto";
import mongoose from "mongoose";

export const RATING_MIN = 1;
export const RATING_MAX = 10;
export const TEXT_MAX = 2000;

export const reviewSchema = new mongoose.Schema({
  _id: { type: String, default: randomUUID },
  user: { type: String, ref: "User", required: true, immutable: true },
  movie: { type: String, ref: "Movie", required: true, immutable: true },
  rating: {
    type: Number, required: true, min: RATING_MIN, max: RATING_MAX,
    validate: { validator: Number.isInteger, message: "Rating must be a whole number." }
  },
  text: { type: String, required: true, trim: true, maxlength: TEXT_MAX }
}, { timestamps: true });

// One review per user per movie; posting again should edit the existing review.
reviewSchema.index({ user: 1, movie: 1 }, { unique: true });
reviewSchema.index({ movie: 1, createdAt: -1 });
reviewSchema.index({ user: 1, createdAt: -1 });
reviewSchema.index({ createdAt: -1 });
