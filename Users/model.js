import mongoose from "mongoose";
import { roles, userSchema } from "./schema.js";

export const User = mongoose.model("User", userSchema);
export const Member = User.discriminator(roles.member, new mongoose.Schema({ favoriteGenres: [String] }));
export const Curator = User.discriminator(roles.curator, new mongoose.Schema({
  specialty: { type: String, default: "" },
  bio: { type: String, default: "" }
}));
export const Admin = User.discriminator(roles.admin, new mongoose.Schema({ permissions: [String] }));
