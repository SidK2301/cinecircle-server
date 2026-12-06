import mongoose from "mongoose";
import { reviewSchema } from "./schema.js";

export const Review = mongoose.model("Review", reviewSchema);
