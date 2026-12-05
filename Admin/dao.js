import { userCleanup } from "../cleanup/userCleanup.js";
import { toSessionUser } from "../Users/dao.js";
import { User } from "../Users/model.js";
import { roles } from "../Users/schema.js";

export function toAdminUser(user) {
  return { ...toSessionUser(user), status: user.status };
}

export async function listUsers() {
  const users = await User.find({}).sort({ username: 1 }).select("username role firstName lastName status");
  return users.map(toAdminUser);
}

export function changeUserRole(user, role) {
  const oldRoleFields = role === roles.member ? { specialty: "", bio: "" } : { favoriteGenres: "" };
  return User.findOneAndUpdate(
    // Keep the old-role check without selecting its discriminator for update casting.
    { _id: user.id, role: { $eq: user.role }, status: "active" },
    { $set: { role }, $unset: oldRoleFields },
    { overwriteDiscriminatorKey: true, strict: false, returnDocument: "after" }
  );
}

export async function deleteUser(uid) {
  const user = await User.findByIdAndUpdate(uid, { $set: { status: "deleting" } });
  if (!user) return;
  for (const cleanup of userCleanup) await cleanup(uid);
  await User.deleteOne({ _id: uid, status: "deleting" });
}
