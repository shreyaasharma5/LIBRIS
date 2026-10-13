import Book from "../models/book.js";
import { resolveBookAccess } from "../services/accessVerificationService.js";

const toReaderUrl = (book, access) => {
  const source = access?.sources?.[0];

  if (
    source?.provider === "gutenberg" &&
    source?.sourceId
  ) {
    return `/reader/gutenberg:${source.sourceId}`;
  }

  if (book?._id) {
    return `/reader/${String(book._id)}`;
  }

  return null;
};

const normalizeBook = (book, access) => {
  const source = access?.sources?.[0];

  return {
    ...book,
    _id: String(book._id),

    source: book.source || "local",

    platformReadable: Boolean(access?.readable),
    onlineAvailable: Boolean(access?.readable),

    accessStatus:
      access?.accessStatus ||
      book.accessStatus ||
      "unverified",

    accessSources:
      access?.sources ||
      book.accessSources ||
      [],

    readUrl: toReaderUrl(book, access),

    availability: access?.readable
      ? "online"
      : "unavailable",

    provider:
      source?.provider ||
      book.provider ||
      "LIBRIS",
  };
};

export const platformBookMiddleware = async (
  req,
  res,
  next
) => {
  const bookId = req.params.bookId;

  if (!bookId) {
    return next();
  }

  try {
    const book = await Book.findById(bookId)
      .populate("library", "name location")
      .lean();

    if (!book) {
      return next();
    }

    /*
     * ONE access decision for the main book.
     * The exact same source is passed to the response.
     */
    const access =
      await resolveBookAccess(book);

    /*
     * Similar books MUST already have a persisted
     * verified source. We do not perform another
     * network verification for every card.
     */
    const similarBooks =
      await Book.find({
        category: book.category,
        _id: { $ne: book._id },

        accessStatus: {
          $in: [
            "full-read",
            "external-read",
            "library-available",
          ],
        },
      })
        .limit(6)
        .populate("library", "name location")
        .lean();

    const normalizedSimilar =
      similarBooks.map((candidate) =>
        normalizeBook(candidate, {
          readable: true,
          accessStatus:
            candidate.accessStatus,
          sources:
            Array.isArray(
              candidate.accessSources
            )
              ? candidate.accessSources.filter(
                  (source) =>
                    source?.status ===
                      "verified" &&
                    source?.readUrl
                )
              : [],
        })
      );

    return res.status(200).json({
      success: true,

      book: normalizeBook(
        book,
        access
      ),

      similarBooks:
        normalizedSimilar,
    });
  } catch (error) {
    console.warn(
      "PLATFORM BOOK ACCESS ERROR:",
      error.message
    );

    return next();
  }
};
