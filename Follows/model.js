import mongoose from "mongoose";
import { followSchema } from "./schema.js";

export const Follow = mongoose.model("Follow", followSchema);
