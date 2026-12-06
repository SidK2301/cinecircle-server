import mongoose from "mongoose";

// _id is the TMDB movie ID as a string, e.g. "603".
export const movieSchema = new mongoose.Schema({
  _id: { type: String, required: true, match: /^\d{1,10}$/ },
  title: { type: String, required: true, trim: true, maxlength: 300 },
  posterPath: { type: String, default: null, maxlength: 200 },
  releaseDate: { type: String, default: null, match: /^\d{4}-\d{2}-\d{2}$/ },
  genres: { type: [String], default: [] },
  // "tmdb" when the fields came from the server's own TMDB lookup; "client" when they came from a
  // client snapshot because TMDB was unreachable. Client data is replaced by TMDB data on the next save.
  source: { type: String, enum: ["tmdb", "client"], default: "client" }
}, { timestamps: true });
