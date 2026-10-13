import express from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { getLearningOverview, createLearningPath, getLearningPath, completeLearningStage } from "../controllers/learningController.js";

const router = express.Router();
const roles = ["student"];
router.get("/overview", protect, authorize(roles), getLearningOverview);
router.post("/paths", protect, authorize(roles), createLearningPath);
router.get("/paths/:id", protect, authorize(roles), getLearningPath);
router.put("/paths/:id/stage", protect, authorize(roles), completeLearningStage);
export default router;
