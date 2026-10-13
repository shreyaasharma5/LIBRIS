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
import { platformSearchMiddleware } from "../middleware/platformSearchMiddleware.js";

const router = express.Router();

/*
|--------------------------------------------------------------------------
| LIBRARY / BOOK MANAGEMENT
|--------------------------------------------------------------------------
*/

router.post(
  "/add-book/:libraryId",
  protect,
  authorize(["librarian"]),
  addBook
);

router.get(
  "/feed",
  protect,
  authorize(["student", "librarian", "admin"]),
  getBooksFeed
);

router.get(
  "/discovery",
  protect,
  authorize(["student", "librarian", "admin"]),
  getBookDiscovery
);

router.get(
  "/library/:libraryId/books",
  protect,
  authorize(["student", "librarian"]),
  getBooksByLibrary
);

/*
|--------------------------------------------------------------------------
| SEARCH
|--------------------------------------------------------------------------
|
| IMPORTANT:
|
| /search/local
|   → existing library-specific search
|
| /search/global
|   → existing HOME search
|      (Open Library / Google Books etc.)
|
| /search/platform
|   → LIBRIS intelligent Explore search
|      AI intent
|      Resource Intelligence
|      relevance ranking
|      access verification
|
|--------------------------------------------------------------------------
*/

router.get(
  "/search/local",
  localSearch
);

router.get(
  "/search/global",
  globalSearch
);

router.get(
  "/search/platform",
  platformSearchMiddleware
);

/*
|--------------------------------------------------------------------------
| BOOK MANAGEMENT
|--------------------------------------------------------------------------
*/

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

/*
|--------------------------------------------------------------------------
| BOOK DETAILS
|--------------------------------------------------------------------------
|
| Keep this AFTER all named routes such as:
|
| /search/local
| /search/global
| /search/platform
|
| Otherwise Express could interpret "search" as a bookId.
|--------------------------------------------------------------------------
*/

router.get(
  "/:bookId",
  protect,
  authorize(["student", "librarian", "admin"]),
  platformBookMiddleware,
  getBookById
);

export default router;