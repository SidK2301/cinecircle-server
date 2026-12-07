import { WatchlistItem } from "../Watchlist/model.js";
import { demoUserIds as ids } from "./identities.js";

// [fixed ID, user, TMDB movie ID]. Only Members and Curators keep a watchlist.
const demoWatchlist = [
  ["12db8db2-0027-4e81-b369-1eab954ed801", ids.demo_member1, "157336"],
  ["12db8db2-0027-4e81-b369-1eab954ed802", ids.demo_member1, "129"],
  ["12db8db2-0027-4e81-b369-1eab954ed803", ids.demo_member2, "238"],
  ["12db8db2-0027-4e81-b369-1eab954ed804", ids.demo_member3, "78"],
  ["12db8db2-0027-4e81-b369-1eab954ed805", ids.demo_curator1, "680"]
];

export async function seedWatchlist() {
  for (const [_id, user, movie] of demoWatchlist) {
    await WatchlistItem.updateOne(
      { $or: [{ _id }, { user, movie }] },
      { $setOnInsert: { _id, user, movie } },
      { upsert: true }
    );
  }
}
