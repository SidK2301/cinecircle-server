import { deleteFollowsByUser } from "../Follows/dao.js";
import { deleteListsByCurator } from "../RecommendationLists/dao.js";

export const userCleanup = [deleteFollowsByUser, deleteListsByCurator];
