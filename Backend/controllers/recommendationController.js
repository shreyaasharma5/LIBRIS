import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import Book from "../models/book.js";
import User from "../models/user.js";
import { calculateFit, scoreForRecommendation } from "../services/personalFitService.js";

const normalizeBook = (book) => ({
  ...book,
  _id: String(book._id),
  accessStatus: book.accessStatus || "unverified",
});

const uniqueById = (books) => {
  const seen = new Set();
  return books.filter((book) => {
    const id = String(book._id);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
};

export const getBookPersonalFit = asyncHandler(async (req, res) => {
  const { bookId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(bookId)) {
    return res.status(400).json({ success: false, message: "Invalid book ID." });
  }

  const [book, user] = await Promise.all([
    Book.findById(bookId).lean(),
    User.findById(req.user._id)
      .populate("wishlist")
      .populate("currentlyBorrowedBooks.book")
      .populate("previouslyBorrowedBooks.book")
      .lean(),
  ]);

  if (!book) {
    return res.status(404).json({ success: false, message: "Book not found." });
  }

  const fit = calculateFit(book, user || {});
  const ownedIds = new Set([
    ...(user?.wishlist || []).map((item) => String(item?._id)),
    ...(user?.currentlyBorrowedBooks || []).map((item) => String(item?.book?._id)),
    ...(user?.previouslyBorrowedBooks || []).map((item) => String(item?.book?._id)),
    String(book._id),
  ]);

  const candidates = await Book.find({ _id: { $nin: [...ownedIds] } })
    .limit(120)
    .lean();

  const recommended = candidates
    .map((candidate) => ({
      book: candidate,
      score: scoreForRecommendation(candidate, user || {}, book),
    }))
    .sort((a, b) => b.score - a.score)
    .reduce((selected, item) => {
      if (selected.length >= 5) return selected;
      const sameCategoryCount = selected.filter(
        (entry) => String(entry.book.category).toLowerCase() === String(item.book.category).toLowerCase()
      ).length;
      if (sameCategoryCount >= 3) return selected;
      selected.push(item);
      return selected;
    }, [])
    .map((item) => normalizeBook(item.book));

  res.status(200).json({
    success: true,
    fit,
    recommendations: uniqueById(recommended),
  });
});
