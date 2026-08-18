import express from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { intelligentSearch } from "../controllers/aiController.js";

const router = express.Router();

// AI search is an authenticated enhancement to the existing search flow.
// If Gemini is unavailable, the controller returns the original query so
// the frontend can continue with the normal LIBRIS search endpoint.
router.post(
  "/search",
  protect,
  authorize(["student", "librarian", "admin"]),
  intelligentSearch
);

export default router;
