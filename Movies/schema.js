import mongoose from "mongoose";

// _id is the TMDB movie ID as a string, e.g. "603". Every stored movie was fetched from TMDB by the server.
export const movieSchema = new mongoose.Schema({
  _id: { type: String, required: true, match: /^\d{1,10}$/ },
  title: { type: String, required: true, trim: true, maxlength: 300 },
  posterPath: { type: String, default: null, maxlength: 200 },
  releaseDate: { type: String, default: null, match: /^\d{4}-\d{2}-\d{2}$/ },
  genres: { type: [String], default: [] }
}, { timestamps: true });
