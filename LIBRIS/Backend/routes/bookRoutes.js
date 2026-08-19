import express from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";
import {
  addBook,
  getBooksFeed,
  getBookDiscovery,
  getBooksByLibrary,
  localSearch,
  globalSearch,
  updateBook,
  deleteBook,
  getBookById,
} from "../controllers/bookController.js";
import { platformBookMiddleware } from "../middleware/platformBookMiddleware.js";

const router = express.Router();

router.post(
  "/add-book/:libraryId",
  protect,
  authorize(["librarian"]),
  addBook
);

router.get("/feed", protect, authorize(["student", "librarian", "admin"]), getBooksFeed);
router.get("/discovery", protect, authorize(["student", "librarian", "admin"]), getBookDiscovery);
router.get("/library/:libraryId/books", protect, authorize(["student", "librarian"]), getBooksByLibrary);

router.get("/search/local", localSearch);
router.get("/search/global", globalSearch);

router.put(
  "/update/:bookId",
  protect,
  authorize(["librarian"]),
  updateBook
);

router.delete(
  "/delete/:bookId",
  protect,
  authorize(["librarian"]),
  deleteBook
);

router.get(
  "/:bookId",
  protect,
  authorize(["student", "librarian", "admin"]),
  platformBookMiddleware,
  getBookById
);

export default router;
