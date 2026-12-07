import { randomUUID } from "node:crypto";
import { RecommendationList } from "./model.js";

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
