import { RecommendationList } from "../RecommendationLists/model.js";
import { demoUserIds as ids } from "./identities.js";

const demoLists = [
  {
    _id: "12db8db2-0027-4e81-b369-1eab954ed601",
    curator: ids.demo_curator1,
    title: "Essential Sci-Fi",
    description: "A starter pack for science fiction fans.",
    items: [
      { movie: "603", note: "Where it all began.", order: 0 },
      { movie: "78", note: "A genre-defining classic.", order: 1 }
    ]
  },
  {
    _id: "12db8db2-0027-4e81-b369-1eab954ed602",
    curator: ids.demo_curator2,
    title: "Cozy Weekend Watches",
    description: "Low-stakes, high-comfort picks.",
    items: [
      { movie: "862", note: "Perfect for a rainy day.", order: 0 }
    ]
  }
];

export async function seedLists() {
  for (const { _id, curator, title, description, items } of demoLists) {
    await RecommendationList.updateOne(
      { _id },
      { $set: { curator, title, description, items } },
      { upsert: true }
    );
  }
}
