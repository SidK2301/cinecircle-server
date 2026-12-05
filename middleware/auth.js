import { findUserById } from "../Users/dao.js";

export function destroySession(req) {
  return new Promise((resolve, reject) =>
    req.session.destroy((error) => error ? reject(error) : resolve())
  );
}

export async function requireUser(req, res, next) {
  const user = req.session.userId && await findUserById(req.session.userId);
  if (!user || user.status !== "active") {
    if (req.session.userId) await destroySession(req);
    return res.status(401).json({ message: "Sign in to continue." });
  }
  req.user = user;
  next();
}

export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ message: "Sign in to continue." });
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ message: "You do not have access to this action." });
  }
  next();
};
