import asyncHandler from "express-async-handler";
import User from "../models/user.js";
import Book from "../models/book.js";

/* -------------------------------------------------------------------------- */
/* ADD TO WISHLIST                                                            */
/* -------------------------------------------------------------------------- */

export const addToWishlist = asyncHandler(
  async (req, res) => {
    const userId = req.user.id;
    const { bookId } = req.body;

    if (!bookId) {
      res.status(400);
      throw new Error("Book ID is required");
    }

    const user = await User.findById(userId);
    const book = await Book.findById(bookId);

    if (!user || !book) {
      res.status(404);
      throw new Error("User or book not found");
    }

    const alreadyExists = user.wishlist.some(
      (id) => id.toString() === bookId.toString()
    );

    if (alreadyExists) {
      res.status(400);
      throw new Error(
        "Book is already in your wishlist"
      );
    }

    user.wishlist.push(bookId);

    await user.save();

    return res.status(200).json({
      success: true,
      message:
        "Book added to wishlist successfully",
    });
  }
);

/* -------------------------------------------------------------------------- */
/* REMOVE FROM WISHLIST                                                       */
/* -------------------------------------------------------------------------- */

export const removeFromWishlist = asyncHandler(
  async (req, res) => {
    const userId = req.user.id;

    /*
     * Support both:
     *
     * DELETE /api/wishlist/remove/:bookId
     *
     * and
     *
     * DELETE /api/wishlist/remove
     * body: { bookId }
     *
     * This makes the endpoint much more resilient
     * to frontend implementations.
     */

    const bookId =
      req.params.bookId ||
      req.body?.bookId;

    if (!bookId) {
      res.status(400);
      throw new Error("Book ID is required");
    }

    const user = await User.findById(userId);

    if (!user) {
      res.status(404);
      throw new Error("User not found");
    }

    const originalLength =
      user.wishlist.length;

    user.wishlist = user.wishlist.filter(
      (id) =>
        id.toString() !==
        bookId.toString()
    );

    /*
     * If nothing was removed, tell the frontend
     * clearly instead of silently pretending
     * everything worked.
     */

    if (
      user.wishlist.length ===
      originalLength
    ) {
      res.status(404);
      throw new Error(
        "Book was not found in your wishlist"
      );
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message:
        "Book removed from wishlist successfully",
    });
  }
);

/* -------------------------------------------------------------------------- */
/* GET WISHLIST                                                               */
/* -------------------------------------------------------------------------- */

export const getWishlist = asyncHandler(
  async (req, res) => {
    const userId = req.user.id;

    const user =
      await User.findById(userId).populate(
        "wishlist"
      );

    if (!user) {
      res.status(404);
      throw new Error("User not found");
    }

    return res.status(200).json({
      success: true,
      wishlist: user.wishlist,
    });
  }
);