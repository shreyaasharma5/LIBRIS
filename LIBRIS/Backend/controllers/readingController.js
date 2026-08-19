import asyncHandler from "express-async-handler";
import Book from "../models/book.js";

const getGutenbergId = (readUrl) => {
  const value = String(readUrl || "").trim();
  const match = value.match(/gutenberg\.org\/(?:ebooks|etext)\/(\d+)/i);
  return match?.[1] || null;
};

const getTextUrl = (id) =>
  `https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`;

const cleanGutenbergText = (text) => {
  const start = text.search(/\*\*\* START OF THE PROJECT GUTENBERG EBOOK/i);
  const end = text.search(/\*\*\* END OF THE PROJECT GUTENBERG EBOOK/i);
  const contentStart = start >= 0 ? text.indexOf("\n", start) + 1 : 0;
  const contentEnd = end > contentStart ? end : text.length;
  return text.slice(contentStart, contentEnd).trim();
};

export const getPlatformBookContent = asyncHandler(async (req, res) => {
  const book = await Book.findById(req.params.bookId).lean();

  if (!book) {
    return res.status(404).json({ success: false, message: "Book not found" });
  }

  const gutenbergId = getGutenbergId(book.readUrl);

  if (!gutenbergId) {
    return res.status(404).json({
      success: false,
      available: false,
      message: "This book is not currently available for online reading on LIBRIS.",
    });
  }

  try {
    const response = await fetch(getTextUrl(gutenbergId), {
      headers: { Accept: "text/plain", "User-Agent": "LIBRIS-Digital-Library/1.0" },
    });

    if (!response.ok) {
      return res.status(404).json({
        success: false,
        available: false,
        message: "This book is not currently available for online reading on LIBRIS.",
      });
    }

    const text = await response.text();
    if (!text.trim()) {
      return res.status(404).json({
        success: false,
        available: false,
        message: "This book is not currently available for online reading on LIBRIS.",
      });
    }

    return res.status(200).json({
      success: true,
      available: true,
      book: {
        _id: String(book._id),
        title: book.title,
        author: book.author,
        coverImageUrl: book.coverImageUrl || null,
      },
      content: cleanGutenbergText(text),
      source: "Project Gutenberg",
      sourceBookId: gutenbergId,
    });
  } catch (error) {
    console.error("PLATFORM READER ERROR:", error.message);
    return res.status(503).json({
      success: false,
      available: false,
      message: "This book is temporarily unavailable for online reading on LIBRIS.",
    });
  }
});
