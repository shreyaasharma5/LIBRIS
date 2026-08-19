import Book from "../models/book.js";
import { rankAvailableRecommendations } from "../services/recommendationService.js";
import {
  searchGutenberg,
  verifyGutenbergReadable,
} from "../services/legalBookSourceService.js";

const AVAILABILITY_CACHE_TTL = 30 * 60 * 1000;
const RECOMMENDATION_SOURCE_BUDGET_MS = 4500;
const availabilityCache = new Map();

const stopWords = new Set([
  "a", "an", "the", "book", "books", "find", "me", "i", "want", "need",
  "recommend", "recommendations", "suggest", "something", "similar", "like",
  "for", "about", "with", "and", "or", "to", "of", "in", "on", "from",
  "beginner", "beginners", "level", "please", "is", "available", "available?",
  "can", "you", "give", "show", "looking", "read", "reading", "online",
]);

const normalize = (value) =>
  String(value || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const tokens = (value) =>
  normalize(value)
    .split(" ")
    .filter((token) => token.length > 1 && !stopWords.has(token));

const getGutenbergId = (readUrl) => {
  const value = String(readUrl || "").trim();
  const match = value.match(/gutenberg\.org\/(?:ebooks|etext)\/(\d+)/i);
  return match?.[1] || null;
};

const verifyLocalReadable = async (book) => {
  const id = getGutenbergId(book?.readUrl);
  if (!id) return false;

  const cacheKey = `local:${book._id}:${id}`;
  const cached = availabilityCache.get(cacheKey);
  if (cached && Date.now() - cached.checkedAt < AVAILABILITY_CACHE_TTL) {
    return cached.available;
  }

  const available = await verifyGutenbergReadable(id);
  availabilityCache.set(cacheKey, { available, checkedAt: Date.now() });
  return available;
};

const buildSearchText = (book) =>
  [book.title, book.author, book.category, book.description, book.summary]
    .map(normalize)
    .filter(Boolean)
    .join(" ");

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

const isNaturalLanguageRequest = (query) => {
  const clean = normalize(query);
  return /^(i want|i need|find me|recommend|suggest|give me|show me|looking for|books? (?:about|like|similar)|something (?:like|about)|can you)/i.test(clean);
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

  if (isNaturalLanguageRequest(clean)) return "";

  if (clean.split(/\s+/).length <= 5 && !/[?!.]$/.test(clean)) {
    return clean;
  }

  return "";
};

const cleanResponseBook = (book) => ({
  ...book,
  _id: String(book._id),
  platformReadable: true,
  availability: "online",
  onlineAvailable: true,
  readUrl: book.source === "gutenberg"
    ? `/reader/gutenberg:${book.sourceId}`
    : `/reader/${String(book._id)}`,
});

const mergeUniqueBooks = (books) => {
  const seen = new Set();
  return books.filter((book) => {
    const key = `${book.source || "local"}:${book.sourceId || book._id}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const findExactBook = (books, requestedTitle) => {
  const target = normalize(requestedTitle);
  if (!target) return null;

  return books.find((book) => {
    const title = normalize(book.title);
    return title === target || title.includes(target) || target.includes(title);
  }) || null;
};

const withSoftTimeout = async (promise, timeoutMs) => {
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((resolve) => {
        timer = setTimeout(() => resolve([]), timeoutMs);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
};

export const platformSearchMiddleware = async (req, res, next) => {
  const originalQuery = String(req.query?.query || "").trim();
  if (!originalQuery) return next();

  try {
    const rawBooks = await Book.find({})
      .populate("library", "name location")
      .select(
        "title author isbn category description summary yearOfPublication coverImageUrl rating quantity availability library readUrl infoUrl"
      )
      .lean();

    // Local books are only eligible when their reader source can actually be
    // verified. Metadata, a cover, or a database record is never enough.
    const localVerifiedResults = await Promise.all(
      rawBooks.map(async (book) => {
        if (!(await verifyLocalReadable(book))) return null;
        return {
          ...book,
          _id: String(book._id),
          source: "local",
          sourceId: String(book._id),
          provider: "LIBRIS Collection",
        };
      })
    );

    const localVerified = localVerifiedResults.filter(Boolean);

    // Keep the primary search fast. We only wait for verification of books
    // returned for the actual query instead of scanning a large popular page.
    const remoteVerified = await searchGutenberg(originalQuery, { limit: 8 });
    let verified = mergeUniqueBooks([...localVerified, ...remoteVerified]);

    const requestedTitle = extractRequestedTitle(originalQuery);
    const exact = findExactBook(verified, requestedTitle || originalQuery);

    if (exact && (!isNaturalLanguageRequest(originalQuery) || requestedTitle)) {
      return res.status(200).json({
        success: true,
        query: originalQuery,
        availabilityStatus: "available",
        searchedTitle: exact.title,
        count: 1,
        books: [cleanResponseBook(exact)],
        recommendations: [],
        providers: {
          local: exact.source === "local",
          gutenberg: exact.source === "gutenberg",
        },
      });
    }

    const queryTokens = tokens(originalQuery);
    const ranked = [...verified]
      .map((book) => ({ book, score: scoreBook(book, queryTokens) }))
      .sort((a, b) => b.score - a.score)
      .filter((item) => item.score > 0)
      .map((item) => item.book);

    if (ranked.length && !requestedTitle) {
      return res.status(200).json({
        success: true,
        query: originalQuery,
        availabilityStatus: "available",
        searchedTitle: "",
        count: Math.min(ranked.length, 20),
        books: ranked.slice(0, 20).map(cleanResponseBook),
        recommendations: [],
        providers: {
          local: localVerified.length > 0,
          gutenberg: remoteVerified.length > 0,
        },
      });
    }

    let recommendationCandidates = verified;

    // IMPORTANT: do not block the main search for a huge popular-source scan.
    // If the exact book is unavailable, use already verified candidates first.
    // A small, time-bounded popular lookup may add more verified candidates,
    // but a slow external source must never turn a normal search into a 20s
    // timeout.
    if (requestedTitle && recommendationCandidates.length < 6) {
      const popularPromise = searchGutenberg("", { limit: 6, popular: true });
      const popularVerified = await withSoftTimeout(
        popularPromise,
        RECOMMENDATION_SOURCE_BUDGET_MS
      );
      recommendationCandidates = mergeUniqueBooks([
        ...recommendationCandidates,
        ...(Array.isArray(popularVerified) ? popularVerified : []),
      ]);
    }

    let recommendations = [];
    if (requestedTitle && recommendationCandidates.length) {
      const recommendedIds = await rankAvailableRecommendations(
        requestedTitle,
        recommendationCandidates
      );

      if (recommendedIds.length) {
        const order = new Map(
          recommendedIds.map((id, index) => [String(id), index])
        );
        recommendations = recommendationCandidates
          .filter((book) => order.has(String(book._id)))
          .sort(
            (a, b) =>
              order.get(String(a._id)) - order.get(String(b._id))
          )
          .slice(0, 6);
      }
    }

    return res.status(200).json({
      success: true,
      query: originalQuery,
      availabilityStatus: "unavailable",
      searchedTitle: requestedTitle || originalQuery,
      count: 0,
      books: [],
      recommendations: recommendations.map(cleanResponseBook),
      providers: {
        local: localVerified.length > 0,
        gutenberg: remoteVerified.length > 0,
      },
    });
  } catch (error) {
    console.error("PLATFORM SEARCH ERROR:", error);

    // Never fall through to legacy metadata-only search providers. If the
    // trusted verification pipeline itself fails, explicitly report that
    // state rather than pretending a metadata result is readable.
    return res.status(503).json({
      success: false,
      availabilityStatus: "unknown",
      message: "Trusted full-text sources are temporarily unavailable. Please try again.",
      books: [],
      recommendations: [],
    });
  }
};
