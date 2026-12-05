import mongoose from "mongoose";

export const followSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  follower: { type: String, ref: "User", required: true },
  following: { type: String, ref: "User", required: true }
}, { timestamps: true });

followSchema.index({ follower: 1, following: 1 }, { unique: true });
followSchema.index({ following: 1, follower: 1 });
