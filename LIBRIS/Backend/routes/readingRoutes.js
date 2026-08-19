import express from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { getPlatformBookContent } from "../controllers/readingController.js";

const router = express.Router();

router.get(
  "/:bookId",
  protect,
  authorize(["student", "librarian", "admin"]),
  getPlatformBookContent
);

export default router;
