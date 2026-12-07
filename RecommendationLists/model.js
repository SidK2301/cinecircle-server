import mongoose from "mongoose";
import { recommendationListSchema } from "./schema.js";

export const RecommendationList = mongoose.model("RecommendationList", recommendationListSchema);
