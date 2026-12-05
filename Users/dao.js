import { Curator, Member, User } from "./model.js";
import { roles } from "./schema.js";

export function createUser({ role, ...fields }) {
  const model = role === roles.curator ? Curator : Member;
  return model.create(fields);
}

export const findUserById = (id) => User.findById(id);
export const findUserByUsername = (username) => User.findOne({ username }).select("+password");
export const findNewestUsers = (limit) =>
  User.find({ status: "active" }).sort({ createdAt: -1, _id: -1 }).limit(limit);

export function updateUser(user, input) {
  const roleFields = {
    [roles.member]: ["favoriteGenres"],
    [roles.curator]: ["specialty", "bio"]
  };
  const allowed = ["firstName", "lastName", "email", "phone", ...(roleFields[user.role] ?? [])];
  const changes = Object.fromEntries(allowed.filter((field) => Object.hasOwn(input, field))
    .map((field) => [field, input[field]]));
  return user.constructor.findOneAndUpdate(
    { _id: user.id, role: user.role, status: "active" },
    { $set: changes },
    { returnDocument: "after", runValidators: true }
  );
}

export function toSessionUser(user) {
  const { _id, username, role, firstName, lastName } = user;
  return { _id, username, role, firstName, lastName };
}

export function toPublicUser(user, viewerId) {
  const profile = { ...toSessionUser(user), createdAt: user.createdAt };
  if (user.role === roles.member) profile.favoriteGenres = user.favoriteGenres;
  if (user.role === roles.curator) {
    profile.specialty = user.specialty;
    profile.bio = user.bio;
  }
  if (user.id === viewerId) {
    profile.email = user.email;
    profile.phone = user.phone;
  }
  return profile;
}
