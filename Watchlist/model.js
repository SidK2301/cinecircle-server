import mongoose from "mongoose";
import { watchlistItemSchema } from "./schema.js";

export const WatchlistItem = mongoose.model("WatchlistItem", watchlistItemSchema);
