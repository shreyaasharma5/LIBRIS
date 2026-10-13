import express from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { getJourneyOverview } from "../controllers/journeyController.js";

const router = express.Router();
router.get("/overview", protect, authorize(["student"]), getJourneyOverview);
export default router;
