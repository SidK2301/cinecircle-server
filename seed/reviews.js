import { Review } from "../Reviews/model.js";
import { demoUserIds as ids } from "./identities.js";

const DAY = 24 * 60 * 60 * 1000;

// [fixed ID, author, TMDB movie ID, rating, text, days ago]. One review per user per movie.
const demoReviews = [
  ["12db8db2-0027-4e81-b369-1eab954ed701", ids.demo_member1, "603", 9, "Still the gold standard for action sci-fi. The lobby scene holds up after all these years.", 20],
  ["12db8db2-0027-4e81-b369-1eab954ed702", ids.demo_member1, "27205", 8, "A heist movie built like a puzzle box. The score does a lot of heavy lifting, in a good way.", 14],
  ["12db8db2-0027-4e81-b369-1eab954ed703", ids.demo_member1, "862", 10, "Funny, warm and surprisingly sharp about friendship. Works just as well as an adult.", 6],
  ["12db8db2-0027-4e81-b369-1eab954ed704", ids.demo_member2, "603", 7, "Great ideas and iconic style, though the middle drags a little for me.", 18],
  ["12db8db2-0027-4e81-b369-1eab954ed705", ids.demo_member2, "155", 10, "The best superhero movie I've seen, mostly because it barely feels like one.", 11],
  ["12db8db2-0027-4e81-b369-1eab954ed706", ids.demo_member2, "13", 8, "Sentimental, but it earns most of it. Great soundtrack.", 3],
  ["12db8db2-0027-4e81-b369-1eab954ed707", ids.demo_member3, "157336", 9, "Big, emotional science fiction. Watch it on the largest screen you can find.", 9],
  ["12db8db2-0027-4e81-b369-1eab954ed708", ids.demo_member3, "680", 6, "Brilliant dialogue, but the jumping timeline wasn't for me.", 2],
  ["12db8db2-0027-4e81-b369-1eab954ed709", ids.demo_curator1, "78", 9, "Slow and atmospheric in the best way. Every frame looks like a painting.", 16],
  ["12db8db2-0027-4e81-b369-1eab954ed710", ids.demo_curator1, "603", 10, "Essential viewing for anyone getting into science fiction.", 12],
  ["12db8db2-0027-4e81-b369-1eab954ed711", ids.demo_curator2, "129", 10, "A gentle, strange and beautiful film. The perfect introduction to Studio Ghibli.", 7],
  ["12db8db2-0027-4e81-b369-1eab954ed712", ids.demo_curator2, "862", 9, "The movie that started it all for computer animation, and it's still a joy.", 4],
  ["12db8db2-0027-4e81-b369-1eab954ed713", ids.demo_curator3, "238", 10, "Patient, operatic storytelling. Every performance is perfect.", 1]
];

/** Upserts the demo reviews by fixed ID, or by author and movie if that user already reviewed it. */
export async function seedReviews() {
  const now = Date.now();
  for (const [_id, user, movie, rating, text, daysAgo] of demoReviews) {
    const createdAt = new Date(now - daysAgo * DAY);
    await Review.updateOne(
      { $or: [{ _id }, { user, movie }] },
      { $set: { rating, text }, $setOnInsert: { _id, user, movie, createdAt, updatedAt: createdAt } },
      { upsert: true, runValidators: true, timestamps: false }
    );
  }
}
