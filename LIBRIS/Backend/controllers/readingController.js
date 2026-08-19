import asyncHandler from "express-async-handler";
import Book from "../models/book.js";
import { getGutenbergBook, getGutenbergText } from "../services/legalBookSourceService.js";

const cleanGutenbergText = (text) => {
  const start = text.search(/\*\*\* START OF THE PROJECT GUTENBERG EBOOK/i);
  const end = text.search(/\*\*\* END OF THE PROJECT GUTENBERG EBOOK/i);
  const contentStart = start >= 0 ? text.indexOf("\n", start) + 1 : 0;
  const contentEnd = end > contentStart ? end : text.length;
  return text.slice(contentStart, contentEnd).trim();
};

const parseGutenbergReaderId = (value) => {
  const match = String(value || "").match(/^gutenberg:(\d+)$/i);
  return match?.[1] || null;
};

export const getPlatformBookContent = asyncHandler(async (req, res) => {
  const remoteId = parseGutenbergReaderId(req.params.bookId);

  if (remoteId) {
    try {
      const book = await getGutenbergBook(remoteId);
      if (!book) {
        return res.status(404).json({
          success: false,
          available: false,
          message: "This book is not currently available for online reading on LIBRIS.",
        });
      }

      const textResult = await getGutenbergText(remoteId);
      if (!textResult?.content) {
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
          _id: `gutenberg:${remoteId}`,
          title: book.title,
          author: book.author,
          coverImageUrl: book.coverImageUrl || null,
        },
        content: cleanGutenbergText(textResult.content),
        source: textResult.source,
        sourceBookId: textResult.sourceBookId,
        sourceUrl: textResult.sourceUrl,
        licenseNotice: textResult.licenseNotice,
      });
    } catch (error) {
      console.error("GUTENBERG READER ERROR:", error.message);
      return res.status(503).json({
        success: false,
        available: false,
        message: "This book is temporarily unavailable for online reading on LIBRIS.",
      });
    }
  }

  const book = await Book.findById(req.params.bookId).lean();

  if (!book) {
    return res.status(404).json({ success: false, message: "Book not found" });
  }

  const localReadUrl = String(book.readUrl || "");
  const gutenbergMatch = localReadUrl.match(/gutenberg\.org\/(?:ebooks|etext)\/(\d+)/i);

  if (!gutenbergMatch?.[1]) {
    return res.status(404).json({
      success: false,
      available: false,
      message: "This book is not currently available for online reading on LIBRIS.",
    });
  }

  try {
    const textResult = await getGutenbergText(gutenbergMatch[1]);
    if (!textResult?.content) {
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
      content: cleanGutenbergText(textResult.content),
      source: textResult.source,
      sourceBookId: textResult.sourceBookId,
      sourceUrl: textResult.sourceUrl,
      licenseNotice: textResult.licenseNotice,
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
