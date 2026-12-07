import { Router } from "express";
import { requireRole, requireUser } from "../middleware/auth.js";
import {
  createList,
  deleteList,
  findListById,
  findListsByCurator,
  findListsForMovie,
  parseListInput,
  updateList
} from "./dao.js";

export const recommendationLists = Router();

recommendationLists.get("/", requireUser, requireRole("CURATOR"), async (req, res) => {
  res.json(await findListsByCurator(req.user.id));
});

recommendationLists.post("/", requireUser, requireRole("CURATOR"), async (req, res) => {
  const fields = parseListInput(req.body);
  if (!fields) {
    return res.status(400).json({ message: "Check the title, description and items and try again." });
  }
  const list = await createList(req.user.id, fields);
  res.status(201).json(list);
});

recommendationLists.get("/:lid", async (req, res) => {
  const list = await findListById(req.params.lid);
  if (!list) return res.status(404).json({ message: "List not found." });
  res.json(list);
});

async function requireOwnerAndCurator(req, res, next) {
  const list = await findListById(req.params.lid);
  if (!list) return res.status(404).json({ message: "List not found." });
  if (!req.user) return res.status(401).json({ message: "Sign in to continue." });
  if (list.curator !== req.user.id || req.user.role !== "CURATOR") {
    return res.status(403).json({ message: "You do not have access to this action." });
  }
  req.list = list;
  next();
}

recommendationLists.put("/:lid", requireUser, requireOwnerAndCurator, async (req, res) => {
  const fields = parseListInput(req.body, { partial: true });
  if (!fields) {
    return res.status(400).json({ message: "Check the title, description and items and try again." });
  }
  const updated = await updateList(req.params.lid, fields);
  res.json(updated);
});

recommendationLists.delete("/:lid", requireUser, requireOwnerAndCurator, async (req, res) => {
  await deleteList(req.params.lid);
  res.status(204).end();
});

export async function listsForMovie(req, res) {
  res.json(await findListsForMovie(req.params.movieId));
}

export async function listsForCurator(req, res) {
  res.json(await findListsByCurator(req.params.uid));
}
