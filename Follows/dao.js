import { randomUUID } from "node:crypto";
import { toSessionUser } from "../Users/dao.js";
import { User } from "../Users/model.js";
import { Follow } from "./model.js";

export async function addFollow(follower, following) {
  try {
    await Follow.updateOne(
      { follower, following },
      { $setOnInsert: { _id: randomUUID() } },
      { upsert: true, timestamps: { updatedAt: false } }
    );
  } catch (error) {
    if (error.code !== 11000 || !error.keyPattern?.follower || !error.keyPattern?.following) throw error;
  }
}

export const removeFollow = (follower, following) => Follow.deleteOne({ follower, following });
export const deleteFollowsByUser = (uid) => Follow.deleteMany({ $or: [{ follower: uid }, { following: uid }] });

async function relatedUsers(filter, field) {
  const follows = await Follow.find(filter).sort({ createdAt: -1, _id: 1 }).select(field).lean();
  const ids = follows.map((follow) => follow[field]);
  const users = await User.find({ _id: { $in: ids }, status: "active" })
    .select("username role firstName lastName");
  const usersById = new Map(users.map((user) => [user.id, toSessionUser(user)]));
  return ids.flatMap((id) => usersById.has(id) ? [usersById.get(id)] : []);
}

export const findFollowers = (uid) => relatedUsers({ following: uid }, "follower");
export const findFollowing = (uid) => relatedUsers({ follower: uid }, "following");
