import Book from "../models/book.js";

const getGutenbergId = (readUrl) => {
  const match = String(readUrl || "").match(/gutenberg\.org\/(?:ebooks|etext)\/(\d+)/i);
  return match?.[1] || null;
};

const normalizeBook = (book, readable) => ({
  ...book,
  _id: String(book._id),
  source: "local",
  platformReadable: readable,
  onlineAvailable: readable,
  readUrl: readable ? `/reader/${String(book._id)}` : null,
  infoUrl: null,
  availability: readable ? "online" : "unavailable",
});

export const platformBookMiddleware = async (req, res, next) => {
  const bookId = req.params.bookId;
  if (!bookId) return next();

  try {
    const book = await Book.findById(bookId)
      .populate("library", "name location")
      .lean();

    if (!book) return next();

    const readable = Boolean(getGutenbergId(book.readUrl));

    const similarBooks = await Book.find({
      category: book.category,
      _id: { $ne: book._id },
    })
      .limit(12)
      .select("title author category coverImageUrl isbn rating readUrl")
      .lean();

    const readableSimilar = similarBooks
      .filter((item) => Boolean(getGutenbergId(item.readUrl)))
      .slice(0, 6)
      .map((item) => normalizeBook(item, true));

    return res.status(200).json({
      success: true,
      book: normalizeBook(book, readable),
      similarBooks: readableSimilar,
    });
  } catch (error) {
    console.warn("PLATFORM BOOK MIDDLEWARE FALLBACK:", error.message);
    return next();
  }
};
