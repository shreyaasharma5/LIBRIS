import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import User from "../models/user.js";
import Book from "../models/book.js";

export const addToWishlist = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { bookId, externalBook } = req.body;

  const user = await User.findById(userId);

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  // LOCAL LIBRIS BOOK
  if (bookId) {
    if (!mongoose.Types.ObjectId.isValid(bookId)) {
      res.status(400);
      throw new Error("Invalid book ID");
    }

    const book = await Book.findById(bookId);

    if (!book) {
      res.status(404);
      throw new Error("Book not found");
    }

    const alreadyExists = user.wishlist.some(
      (id) => id.toString() === bookId.toString()
    );

    if (alreadyExists) {
      res.status(400);
      throw new Error("Book is already in your wishlist");
    }

    user.wishlist.push(bookId);
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Book added to wishlist successfully",
    });
  }

  // EXTERNAL BOOK
  if (externalBook) {
    const {
      externalId,
      source,
      title,
      author,
      isbn,
      description,
      yearOfPublication,
      coverImageUrl,
      readUrl,
      infoUrl,
    } = externalBook;

    if (!externalId || !source || !title) {
      res.status(400);
      throw new Error("External book information is incomplete");
    }

    const alreadyExists = user.externalWishlist.some(
      (book) =>
        book.externalId === externalId &&
        book.source === source
    );

    if (alreadyExists) {
      res.status(400);
      throw new Error("Book is already in your wishlist");
    }

    user.externalWishlist.push({
      externalId,
      source,
      title,
      author: author || "Unknown Author",
      isbn: isbn || "",
      description: description || "",
      yearOfPublication: yearOfPublication || null,
      coverImageUrl: coverImageUrl || "",
      readUrl: readUrl || "",
      infoUrl: infoUrl || "",
    });

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Book added to wishlist successfully",
    });
  }

  res.status(400);
  throw new Error("No book information provided");
});

export const removeFromWishlist = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { type, bookId, source } = req.body;

  const user = await User.findById(userId);

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  if (type === "local") {
    user.wishlist = user.wishlist.filter(
      (id) => id.toString() !== bookId.toString()
    );
  } else if (type === "external") {
    user.externalWishlist = user.externalWishlist.filter(
      (book) =>
        !(
          book.externalId === bookId &&
          book.source === source
        )
    );
  } else {
    res.status(400);
    throw new Error("Invalid wishlist item type");
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: "Book removed from wishlist successfully",
  });
});

export const getWishlist = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  const user = await User.findById(userId)
    .populate({
      path: "wishlist",
      populate: {
        path: "library",
        select: "name",
      },
    });

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  res.status(200).json({
    success: true,
    wishlist: user.wishlist || [],
    externalWishlist: user.externalWishlist || [],
  });
});