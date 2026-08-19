import Book from "../models/book.js";

const getGutenbergId = (readUrl) => {
  const match = String(readUrl || "").match(/gutenberg\.org\/(?:ebooks|etext)\/(\d+)/i);
  return match?.[1] || null;
};

export const platformBookMiddleware = async (req, res, next) => {
  const bookId = req.params.bookId;
  if (!bookId) return next();

  try {
    const book = await Book.findById(bookId).populate("library", "name location").lean();
    if (!book) return next();

    const gutenbergId = getGutenbergId(book.readUrl);
    if (!gutenbergId) return next();

    const similarBooks = await Book.find({
      category: book.category,
      _id: { $ne: book._id },
    })
      .limit(12)
      .select("title author category coverImageUrl isbn rating readUrl")
      .lean();

    const readableSimilar = similarBooks.filter((item) => Boolean(getGutenbergId(item.readUrl)));

    return res.status(200).json({
      success: true,
      book: {
        ...book,
        _id: String(book._id),
        source: "local",
        platformReadable: true,
        onlineAvailable: true,
        readUrl: `/reader/${String(book._id)}`,
        infoUrl: null,
        availability: "online",
      },
      similarBooks: readableSimilar.slice(0, 6).map((item) => ({
        ...item,
        _id: String(item._id),
        source: "local",
        platformReadable: true,
        onlineAvailable: true,
        readUrl: `/reader/${String(item._id)}`,
        infoUrl: null,
        availability: "online",
      })),
    });
  } catch (error) {
    console.warn("PLATFORM BOOK MIDDLEWARE FALLBACK:", error.message);
    return next();
  }
};
