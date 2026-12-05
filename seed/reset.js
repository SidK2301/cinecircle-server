import mongoose from "mongoose";
import { userCleanup } from "../cleanup/userCleanup.js";
import { User } from "../Users/model.js";
import { readSeedConfig, seedAll } from "./all.js";
import { demoUsers } from "./identities.js";

function requireLocal(uri) {
  let url;
  try {
    url = new URL(uri);
  } catch {
    throw new Error("seed:reset requires a valid local MongoDB connection string.");
  }
  if (url.protocol !== "mongodb:" || !["localhost", "127.0.0.1"].includes(url.hostname)) {
    throw new Error("seed:reset only runs against local MongoDB.");
  }
}

try {
  const { uri, password } = readSeedConfig();
  requireLocal(uri);
  await mongoose.connect(uri, { directConnection: true });
  for (const { _id } of demoUsers) {
    for (const cleanup of userCleanup) await cleanup(_id);
  }
  await User.deleteMany({ _id: { $in: demoUsers.map((user) => user._id) } });
  await seedAll(password);
  console.log("Local demo accounts and their associated data were reset.");
} catch (error) {
  console.error(error.name === "Error" ? error.message : error.name);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
