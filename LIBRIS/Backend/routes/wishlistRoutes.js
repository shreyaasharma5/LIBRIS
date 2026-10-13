import express from "express";

import {
  addToWishlist,
  removeFromWishlist,
  getWishlist,
} from "../controllers/wishlistController.js";

import {
  protect,
  authorize,
} from "../middleware/authMiddleware.js";

const router = express.Router();

/* -------------------------------------------------------------------------- */
/* ADD                                                                        */
/* -------------------------------------------------------------------------- */

router.post(
  "/add",
  protect,
  authorize(["student"]),
  addToWishlist
);

/* -------------------------------------------------------------------------- */
/* REMOVE                                                                     */
/* -------------------------------------------------------------------------- */

/*
 * Primary route used by Home.
 */
router.delete(
  "/remove/:bookId",
  protect,
  authorize(["student"]),
  removeFromWishlist
);

/*
 * Compatibility route.
 *
 * Allows:
 * DELETE /api/wishlist/remove
 * body: { bookId }
 */
router.delete(
  "/remove",
  protect,
  authorize(["student"]),
  removeFromWishlist
);

/* -------------------------------------------------------------------------- */
/* GET                                                                        */
/* -------------------------------------------------------------------------- */

router.get(
  "/",
  protect,
  authorize(["student"]),
  getWishlist
);

export default router;