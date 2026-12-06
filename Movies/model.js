import mongoose from "mongoose";
import { movieSchema } from "./schema.js";

export const Movie = mongoose.model("Movie", movieSchema);
