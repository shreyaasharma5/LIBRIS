
import express from "express";
import {
  addToWishlist,
  removeFromWishlist,
  getWishlist,
} from "../controllers/wishlistController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/add", protect, authorize(["student"]), addToWishlist);
router.delete("/remove/:bookId", protect, authorize(["student"]), removeFromWishlist);
router.get("/", protect, authorize(["student"]), getWishlist);

export default router;
