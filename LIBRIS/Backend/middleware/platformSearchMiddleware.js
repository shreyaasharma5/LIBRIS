import Book from "../models/book.js";
import { rankAvailableRecommendations } from "../services/recommendationService.js";
import {
  searchGutenberg,
  verifyGutenbergReadable,
} from "../services/legalBookSourceService.js";

const AVAILABILITY_CACHE_TTL = 30 * 60 * 1000;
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
  if (!clean || isNaturalLanguageRequest(clean)) return "";

  const patterns = [
    /(?:similar to|similar books? (?:to|like)|books like)\s+["“]?(.+?)["”]?$/i,
    /(?:is|for)\s+["“]?(.+?)["”]?\s+(?:available|available\?)/i,
  ];

  for (const pattern of patterns) {
    const match = clean.match(pattern);
    if (match?.[1]) return match[1].trim();
  }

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

export const platformSearchMiddleware = async (req, res, next) => {
  const originalQuery = String(req.query?.query || "").trim();
  if (!originalQuery) return next();

  try {
    // 1. Verify the books already owned by LIBRIS.
    const rawBooks = await Book.find({})
      .populate("library", "name location")
      .select(
        "title author isbn category description summary yearOfPublication coverImageUrl rating quantity availability library readUrl infoUrl"
      )
      .lean();

    const localVerified = [];
    for (const book of rawBooks) {
      if (await verifyLocalReadable(book)) {
        localVerified.push({
          ...book,
          _id: String(book._id),
          source: "local",
          sourceId: String(book._id),
          provider: "LIBRIS Collection",
        });
      }
    }

    // 2. Search the large legal full-text Gutenberg collection.
    //    Gutendex is used for catalog discovery; actual readability is verified
    //    against the Gutenberg mirror before a result is ever returned.
    const remoteVerified = await searchGutenberg(originalQuery, { limit: 12 });
    let verified = mergeUniqueBooks([...localVerified, ...remoteVerified]);

    const requestedTitle = extractRequestedTitle(originalQuery);
    const exact = findExactBook(verified, requestedTitle || originalQuery);

    // 3. Exact title search wins. If the exact book exists in either supported
    //    source and its full text was verified, it is immediately readable.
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

    // 4. Normal/natural-language discovery uses only verified readable books.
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

    // 5. The exact book is not available. Build a recommendation candidate
    //    pool from VERIFIED readable books only. Add popular Gutenberg titles
    //    so a small local collection does not make recommendations empty.
    let recommendationCandidates = verified;
    if (requestedTitle && recommendationCandidates.length < 12) {
      const popularVerified = await searchGutenberg("", { limit: 24, popular: true });
      recommendationCandidates = mergeUniqueBooks([
        ...recommendationCandidates,
        ...popularVerified,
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
    return next();
  }
};
