import { deleteFollowsByUser } from "../Follows/dao.js";
import { deleteReviewsByUser } from "../Reviews/dao.js";
import { deleteListsByCurator } from "../RecommendationLists/dao.js";
import { deleteWatchlistByUser } from "../Watchlist/dao.js";

export const userCleanup = [deleteFollowsByUser, deleteReviewsByUser, deleteListsByCurator, deleteWatchlistByUser];
