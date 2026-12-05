import { randomUUID } from "node:crypto";
import mongoose from "mongoose";

export const roles = { member: "MEMBER", curator: "CURATOR", admin: "ADMIN" };

export const userSchema = new mongoose.Schema({
  _id: { type: String, default: randomUUID },
  username: { type: String, required: true, unique: true, immutable: true },
  password: { type: String, required: true, select: false },
  firstName: { type: String, default: "" },
  lastName: { type: String, default: "" },
  email: { type: String, default: "" },
  phone: { type: String, default: "" },
  status: { type: String, enum: ["active", "deleting"], default: "active" }
}, { discriminatorKey: "role", timestamps: true });
