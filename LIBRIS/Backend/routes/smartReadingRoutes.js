import express from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";
import {
  getCurrentReading,
  getReadingProgress,
  saveReadingProgress,
  askSmartReading,
} from "../controllers/smartReadingController.js";

const router = express.Router();
const roles = ["student", "librarian", "admin"];

router.get("/progress", protect, authorize(roles), getCurrentReading);
router.get("/progress/:bookId", protect, authorize(roles), getReadingProgress);
router.put("/progress/:bookId", protect, authorize(roles), saveReadingProgress);
router.post("/ask", protect, authorize(roles), askSmartReading);

export default router;
