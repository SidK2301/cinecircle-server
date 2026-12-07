import mongoose from "mongoose";

export const recommendationListSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  curator: { type: String, ref: "User", required: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, trim: true, default: "" },
  items: [{
    movie: { type: String, required: true },
    note: { type: String, trim: true, default: "" },
    order: { type: Number, required: true }
  }]
}, { timestamps: true });

recommendationListSchema.index({ curator: 1, createdAt: -1 });
recommendationListSchema.index({ "items.movie": 1 });
