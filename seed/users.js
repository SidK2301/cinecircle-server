import bcrypt from "bcryptjs";
import { User } from "../Users/model.js";
import { roles } from "../Users/schema.js";
import { demoUsers } from "./identities.js";

export async function seedUsers(password) {
  for (const { _id, username, role } of demoUsers) {
    const roleFields = role === roles.curator
      ? { specialty: "Movie recommendations", bio: "Collecting movies worth revisiting." }
      : role === roles.member ? { favoriteGenres: ["Drama"] } : { permissions: ["manage-users", "moderate-reviews"] };
    const otherFields = Object.fromEntries(["specialty", "bio", "favoriteGenres", "permissions"]
      .filter((field) => !Object.hasOwn(roleFields, field))
      .map((field) => [field, ""]));

    await User.updateOne(
      { _id },
      {
        $set: { role, status: "active", password: await bcrypt.hash(password, 10), ...roleFields },
        $setOnInsert: { username },
        $unset: otherFields
      },
      { upsert: true, overwriteDiscriminatorKey: true, strict: false, setDefaultsOnInsert: false }
    );
  }
}
