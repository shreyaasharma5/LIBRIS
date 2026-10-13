import express from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { getBookPersonalFit } from "../controllers/recommendationController.js";

const router = express.Router();

router.get(
  "/book/:bookId/fit",
  protect,
  authorize(["student", "librarian", "admin"]),
  getBookPersonalFit
);

export default router;
