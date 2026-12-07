import { randomUUID } from "node:crypto";
import { RecommendationList } from "./model.js";

const TITLE_MAX = 200;
const DESCRIPTION_MAX = 2000;
const NOTE_MAX = 500;
const TMDB_ID = /^\d{1,10}$/;

/**
 * Checks { title, description, items } from a request body. With partial, any field may be left
 * out (for edits). Returns the clean fields, or null if anything is invalid.
 */
export function parseListInput(input, { partial = false } = {}) {
  if (!input || typeof input !== "object") return null;
  const fields = {};

  if (input.title !== undefined || !partial) {
    const title = input.title;
    if (typeof title !== "string") return null;
    const trimmed = title.trim();
    if (!trimmed || trimmed.length > TITLE_MAX) return null;
    fields.title = trimmed;
  }

  if (input.description !== undefined) {
    if (typeof input.description !== "string") return null;
    const trimmed = input.description.trim();
    if (trimmed.length > DESCRIPTION_MAX) return null;
    fields.description = trimmed;
  } else if (!partial) {
    fields.description = "";
  }

  if (input.items !== undefined) {
    if (!Array.isArray(input.items)) return null;
    const items = [];
    for (const [index, item] of input.items.entries()) {
      if (!item || typeof item !== "object") return null;
      if (!TMDB_ID.test(item.movie)) return null;
      if (item.note !== undefined && typeof item.note !== "string") return null;
      const note = typeof item.note === "string" ? item.note.trim() : "";
      if (note.length > NOTE_MAX) return null;
      const order = Number.isInteger(item.order) ? item.order : index;
      items.push({ movie: item.movie, note, order });
    }
    fields.items = items;
  } else if (!partial) {
    fields.items = [];
  }

  return fields;
}

export function createList(curator, { title, description = "", items = [] }) {
  return RecommendationList.create({
    _id: randomUUID(),
    curator,
    title,
    description,
    items: items.map((item, index) => ({ ...item, order: item.order ?? index }))
  });
}

export const findListById = (id) => RecommendationList.findById(id).lean();

export const findListsByCurator = (curator) =>
  RecommendationList.find({ curator }).sort({ createdAt: -1 }).lean();

export const findListsForMovie = (movieId) =>
  RecommendationList.find({ "items.movie": movieId }).sort({ createdAt: -1 }).lean();

export function updateList(id, { title, description, items }) {
  const update = {};
  if (title !== undefined) update.title = title;
  if (description !== undefined) update.description = description;
  if (items !== undefined) {
    update.items = items.map((item, index) => ({ ...item, order: item.order ?? index }));
  }
  return RecommendationList.findByIdAndUpdate(id, update, { new: true }).lean();
}

export const deleteList = (id) => RecommendationList.deleteOne({ _id: id });
export const deleteListsByCurator = (uid) => RecommendationList.deleteMany({ curator: uid });
