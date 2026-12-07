import { deleteFollowsByUser } from "../Follows/dao.js";
import { deleteReviewsByUser } from "../Reviews/dao.js";

export const userCleanup = [deleteFollowsByUser, deleteReviewsByUser];
