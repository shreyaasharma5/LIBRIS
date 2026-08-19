import Book from "../models/book.js";

const AVAILABILITY_CACHE_TTL = 10 * 60 * 1000;
const availabilityCache = new Map();

const getGutenbergId = (readUrl) => {
  const match = String(readUrl || "").match(/gutenberg\.org\/(?:ebooks|etext)\/(\d+)/i);
  return match?.[1] || null;
};

const getGutenbergTextUrl = (id) => `https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`;

const verifyPlatformReadable = async (book) => {
  const gutenbergId = getGutenbergId(book?.readUrl);
  if (!gutenbergId) return false;

  const cacheKey = `${book._id}:${gutenbergId}`;
  const cached = availabilityCache.get(cacheKey);
  if (cached && Date.now() - cached.checkedAt < AVAILABILITY_CACHE_TTL) {
    return cached.available;
  }

  let available = false;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    const response = await fetch(getGutenbergTextUrl(gutenbergId), {
      method: "HEAD",
      redirect: "follow",
      signal: controller.signal,
      headers: { "User-Agent": "LIBRIS-Digital-Library/1.0" },
    });
    clearTimeout(timeout);

    const contentType = (response.headers.get("content-type") || "").toLowerCase();
    available = response.ok && (
      contentType.includes("text") ||
      contentType.includes("octet-stream")
    );

    if (!available) {
      const getController = new AbortController();
      const getTimeout = setTimeout(() => getController.abort(), 4000);
      const getResponse = await fetch(getGutenbergTextUrl(gutenbergId), {
        method: "GET",
        redirect: "follow",
        headers: {
          Range: "bytes=0-1024",
          "User-Agent": "LIBRIS-Digital-Library/1.0",
        },
        signal: getController.signal,
      });
      clearTimeout(getTimeout);
      available = getResponse.ok;
    }
  } catch {
    available = false;
  }

  availabilityCache.set(cacheKey, {
    available,
    checkedAt: Date.now(),
  });

  return available;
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

    const readable = await verifyPlatformReadable(book);

    const candidateBooks = await Book.find({
      category: book.category,
      _id: { $ne: book._id },
    })
      .limit(20)
      .select("title author category description summary coverImageUrl isbn rating quantity availability readUrl")
      .lean();

    const readableSimilar = [];
    for (const candidate of candidateBooks) {
      if (readableSimilar.length >= 6) break;
      if (await verifyPlatformReadable(candidate)) {
        readableSimilar.push(normalizeBook(candidate, true));
      }
    }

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
