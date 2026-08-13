import asyncHandler from "express-async-handler";
import User from "../models/user.js";
import Book from "../models/book.js";


export const addToWishlist = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { bookId } = req.body;

  
  const user = await User.findById(userId);
  const book = await Book.findById(bookId);

  if (!user || !book) {
    res.status(404);
    throw new Error("User or book not found");
  }

  
  if (user.wishlist.includes(bookId)) {
    res.status(400);
    throw new Error("Book is already in your wishlist");
  }


  user.wishlist.push(bookId);
  await user.save();

  res.status(200).json({
    success: true,
    message: "Book added to wishlist successfully",
  });
});

export const removeFromWishlist = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { bookId } = req.params;

  
  const user = await User.findById(userId);

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  
  user.wishlist = user.wishlist.filter(
    (id) => id.toString() !== bookId.toString()
  );
  await user.save();

  res.status(200).json({
    success: true,
    message: "Book removed from wishlist successfully",
  });
});

export const getWishlist = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  
  const user = await User.findById(userId).populate("wishlist");

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  res.status(200).json({
    success: true,
    wishlist: user.wishlist,
  });
});
