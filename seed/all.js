import "dotenv/config";
import { pathToFileURL } from "node:url";
import mongoose from "mongoose";
import { Follow } from "../Follows/model.js";
import { User } from "../Users/model.js";
import { RecommendationList } from "../RecommendationLists/model.js";
import { seedFollows } from "./follows.js";
import { seedUsers } from "./users.js";
import { seedLists } from "./lists.js";
// Shreyash: import seedMovies and seedReviews here.

export function readSeedConfig() {
  const { DATABASE_CONNECTION_STRING, SEED_PASSWORD } = process.env;
  if (!DATABASE_CONNECTION_STRING) throw new Error("Set DATABASE_CONNECTION_STRING before seeding.");
  if (!SEED_PASSWORD || SEED_PASSWORD.length < 8 || Buffer.byteLength(SEED_PASSWORD) > 72) {
    throw new Error("Set SEED_PASSWORD to at least 8 characters and at most 72 bytes.");
  }
  return { uri: DATABASE_CONNECTION_STRING, password: SEED_PASSWORD };
}

export async function seedAll(password) {
  await Promise.all([User.init(), Follow.init(), RecommendationList.init()]);
  await seedUsers(password);
  await seedFollows();
  // await seedMovies();
  // await seedReviews();
  await seedLists();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const { uri, password } = readSeedConfig();
    await mongoose.connect(uri);
    await seedAll(password);
    console.log("Demo records seeded.");
  } catch (error) {
    console.error(error.code === 11000 ? "A demo username or follow conflicts with an existing record." : error.name === "Error" ? error.message : error.name);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
