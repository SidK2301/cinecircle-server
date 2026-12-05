import { roles } from "../Users/schema.js";

export const demoUsers = [
  { _id: "12db8db2-0027-4e81-b369-1eab954ed401", username: "demo_admin", role: roles.admin },
  { _id: "12db8db2-0027-4e81-b369-1eab954ed411", username: "demo_member1", role: roles.member },
  { _id: "12db8db2-0027-4e81-b369-1eab954ed412", username: "demo_member2", role: roles.member },
  { _id: "12db8db2-0027-4e81-b369-1eab954ed413", username: "demo_member3", role: roles.member },
  { _id: "12db8db2-0027-4e81-b369-1eab954ed421", username: "demo_curator1", role: roles.curator },
  { _id: "12db8db2-0027-4e81-b369-1eab954ed422", username: "demo_curator2", role: roles.curator },
  { _id: "12db8db2-0027-4e81-b369-1eab954ed423", username: "demo_curator3", role: roles.curator }
];

export const demoUserIds = Object.fromEntries(demoUsers.map(({ username, _id }) => [username, _id]));
