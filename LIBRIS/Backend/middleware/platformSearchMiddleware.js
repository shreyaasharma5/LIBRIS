import Book from "../models/book.js";
import { rankAvailableRecommendations } from "../services/recommendationService.js";

const AVAILABILITY_CACHE_TTL = 10 * 60 * 1000;
const availabilityCache = new Map();

const stopWords = new Set([
  "a", "an", "the", "book", "books", "find", "me", "i", "want", "need",
  "recommend", "recommendations", "suggest", "something", "similar", "like",
  "for", "about", "with", "and", "or", "to", "of", "in", "on", "from",
  "beginner", "beginners", "level", "please", "is", "available", "available?",
  "can", "you", "give", "show", "looking"
]);

const normalize = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
const tokens = (value) => normalize(value).split(" ").filter((token) => token.length > 1 && !stopWords.has(token));

const getGutenbergId = (readUrl) => {
  const value = String(readUrl || "").trim();
  const match = value.match(/gutenberg\.org\/(?:ebooks|etext)\/(\d+)/i);
  return match?.[1] || null;
};

const getGutenbergTextUrl = (id) => `https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`;

const verifyPlatformReadable = async (book) => {
  const id = getGutenbergId(book?.readUrl);
  if (!id) return false;

  const cacheKey = `${book._id}:${id}`;
  const cached = availabilityCache.get(cacheKey);
  if (cached && Date.now() - cached.checkedAt < AVAILABILITY_CACHE_TTL) return cached.available;

  let available = false;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    const response = await fetch(getGutenbergTextUrl(id), {
      method: "HEAD",
      redirect: "follow",
      signal: controller.signal,
      headers: { "User-Agent": "LIBRIS-Digital-Library/1.0" },
    });
    clearTimeout(timeout);
    const contentType = response.headers.get("content-type") || "";
    available = response.ok && (contentType.toLowerCase().includes("text") || contentType.toLowerCase().includes("octet-stream"));

    if (!available) {
      const getController = new AbortController();
      const getTimeout = setTimeout(() => getController.abort(), 4000);
      const getResponse = await fetch(getGutenbergTextUrl(id), {
        method: "GET",
        redirect: "follow",
        headers: { Range: "bytes=0-1024", "User-Agent": "LIBRIS-Digital-Library/1.0" },
        signal: getController.signal,
      });
      clearTimeout(getTimeout);
      available = getResponse.ok;
    }
  } catch {
    available = false;
  }

  availabilityCache.set(cacheKey, { available, checkedAt: Date.now() });
  return available;
};

const buildSearchText = (book) => [book.title, book.author, book.category, book.description, book.summary].map(normalize).filter(Boolean).join(" ");

const scoreBook = (book, queryTokens) => {
  if (!queryTokens.length) return 0;
  const titleTokens = new Set(tokens(book.title));
  const authorTokens = new Set(tokens(book.author));
  const textTokens = new Set(tokens(buildSearchText(book)));
  let score = 0;
  for (const token of queryTokens) {
    if (titleTokens.has(token)) score += 12;
    else if (authorTokens.has(token)) score += 8;
    else if (textTokens.has(token)) score += 3;
  }
  const normalizedQuery = queryTokens.join(" ");
  const normalizedTitle = normalize(book.title);
  if (normalizedTitle === normalizedQuery) score += 100;
  if (normalizedTitle.includes(normalizedQuery)) score += 40;
  return score + Number(book.rating || 0);
};

const extractRequestedTitle = (query) => {
  const clean = String(query || "").trim();
  if (!clean) return "";
  const patterns = [
    /(?:similar to|similar books? (?:to|like)|books like)\s+["“]?(.+?)["”]?$/i,
    /(?:is|for)\s+["“]?(.+?)["”]?\s+(?:available|available\?)/i,
  ];
  for (const pattern of patterns) {
    const match = clean.match(pattern);
    if (match?.[1]) return match[1].trim();
  }
  if (clean.split(/\s+/).length <= 5 && !/[?!.]$/.test(clean)) return clean;
  return "";
};

const cleanResponseBook = (book) => ({
  ...book,
  _id: String(book._id),
  source: "local",
  platformReadable: true,
  availability: "online",
  readUrl: `/reader/${String(book._id)}`,
  infoUrl: null,
});

export const platformSearchMiddleware = async (req, res, next) => {
  const originalQuery = String(req.query?.query || "").trim();
  if (!originalQuery) return next();

  try {
    const rawBooks = await Book.find({})
      .populate("library", "name location")
      .select("title author isbn category description summary yearOfPublication coverImageUrl rating quantity availability library readUrl infoUrl")
      .lean();

    const verified = [];
    for (const book of rawBooks) {
      if (await verifyPlatformReadable(book)) verified.push(book);
    }

    const requestedTitle = extractRequestedTitle(originalQuery);
    const normalizedRequestedTitle = normalize(requestedTitle);
    const exact = normalizedRequestedTitle
      ? verified.find((book) => {
          const title = normalize(book.title);
          return title === normalizedRequestedTitle || title.includes(normalizedRequestedTitle) || normalizedRequestedTitle.includes(title);
        })
      : null;

    const queryTokens = tokens(originalQuery);
    const ranked = [...verified]
      .map((book) => ({ book, score: scoreBook(book, queryTokens) }))
      .sort((a, b) => b.score - a.score)
      .filter((item) => item.score > 0)
      .map((item) => item.book);

    let recommendations = [];

    if (exact) {
      recommendations = verified
        .filter((book) => String(book._id) !== String(exact._id))
        .slice(0, 6);
    } else if (requestedTitle && verified.length) {
      const recommendedIds = await rankAvailableRecommendations(requestedTitle, verified);
      if (recommendedIds.length) {
        const order = new Map(recommendedIds.map((id, index) => [String(id), index]));
        recommendations = [...verified]
          .filter((book) => order.has(String(book._id)))
          .sort((a, b) => order.get(String(a._id)) - order.get(String(b._id)))
          .slice(0, 6);
      }
    }

    const recommendationResponse = recommendations.map(cleanResponseBook);

    if (exact) {
      return res.status(200).json({
        success: true,
        query: originalQuery,
        availabilityStatus: "available",
        searchedTitle: exact.title,
        count: 1,
        books: [cleanResponseBook(exact)],
        recommendations: recommendationResponse,
        providers: { local: true, openLibrary: false, googleBooks: false },
      });
    }

    if (requestedTitle) {
      return res.status(200).json({
        success: true,
        query: originalQuery,
        availabilityStatus: "unavailable",
        searchedTitle: requestedTitle,
        count: 0,
        books: [],
        recommendations: recommendationResponse,
        providers: { local: false, openLibrary: false, googleBooks: false },
      });
    }

    return res.status(200).json({
      success: true,
      query: originalQuery,
      availabilityStatus: ranked.length ? "available" : "unavailable",
      searchedTitle: "",
      count: Math.min(ranked.length, 20),
      books: ranked.slice(0, 20).map(cleanResponseBook),
      recommendations: [],
      providers: { local: ranked.length > 0, openLibrary: false, googleBooks: false },
    });
  } catch (error) {
    console.error("PLATFORM SEARCH ERROR:", error);
    return next();
  }
};
