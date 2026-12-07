import { Movie } from "../Movies/model.js";
import { MovieUnavailableError, upsertMovie } from "../Movies/dao.js";

// Movies used by the demo reviews, watchlists and recommendation lists. Details come from TMDB;
// the title is only a fallback for when TMDB can't be reached while seeding.
export const demoMovies = [
  ["603", "The Matrix"],
  ["78", "Blade Runner"],
  ["862", "Toy Story"],
  ["27205", "Inception"],
  ["155", "The Dark Knight"],
  ["157336", "Interstellar"],
  ["129", "Spirited Away"],
  ["238", "The Godfather"],
  ["680", "Pulp Fiction"],
  ["13", "Forrest Gump"]
];

// Marks a fallback record as out of date, so the app refreshes it from TMDB the first time it's used.
const STALE = new Date(0);

/** Stores each demo movie from TMDB. Returns how many had to use the title-only fallback. */
export async function seedMovies() {
  let fallbacks = 0;
  for (const [_id, title] of demoMovies) {
    try {
      if (!(await upsertMovie(_id))) throw new Error(`TMDB has no movie with ID ${_id}; fix seed/movies.js.`);
    } catch (error) {
      if (!(error instanceof MovieUnavailableError)) throw error;
      fallbacks += 1;
      await Movie.updateOne(
        { _id },
        { $setOnInsert: { title, posterPath: null, releaseDate: null, genres: [], createdAt: STALE, updatedAt: STALE } },
        { upsert: true, timestamps: false }
      );
    }
  }
  return fallbacks;
}
