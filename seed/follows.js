import { Follow } from "../Follows/model.js";
import { demoUserIds as ids } from "./identities.js";

const demoFollows = [
  ["12db8db2-0027-4e81-b369-1eab954ed501", ids.demo_member1, ids.demo_curator1],
  ["12db8db2-0027-4e81-b369-1eab954ed502", ids.demo_member2, ids.demo_curator1],
  ["12db8db2-0027-4e81-b369-1eab954ed503", ids.demo_member1, ids.demo_member2],
  ["12db8db2-0027-4e81-b369-1eab954ed504", ids.demo_curator1, ids.demo_curator2]
];

export async function seedFollows() {
  for (const [_id, follower, following] of demoFollows) {
    await Follow.updateOne(
      { $or: [{ _id }, { follower, following }] },
      { $set: { follower, following }, $setOnInsert: { _id } },
      { upsert: true }
    );
  }
}
