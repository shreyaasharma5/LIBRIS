import jwt from "jsonwebtoken";
import { understandLibrarySearch } from "../services/geminiSearchService.js";

const shouldUseAiSearch = (query) => {
  const cleanQuery = String(query || "").trim();

  if (cleanQuery.length < 18) {
    return false;
  }

  const naturalLanguageSignals = [
    "i want",
    "i need",
    "find me",
    "find books",
    "recommend",
    "suggest",
    "looking for",
    "something",
    "similar to",
    "similar books",
    "books like",
    "beginner",
    "learn",
    "help me",
    "mood",
    "romantic",
    "psychological",
    "thriller",
    "programming",
    "for beginners",
  ];

  const normalized = cleanQuery.toLowerCase();

  return (
    naturalLanguageSignals.some((signal) =>
      normalized.includes(signal)
    ) || cleanQuery.split(/\s+/).length >= 5
  );
};

export const aiSearchMiddleware = async (req, res, next) => {
  const originalQuery = String(req.query?.query || "").trim();

  if (!originalQuery || !shouldUseAiSearch(originalQuery)) {
    return next();
  }

  // Do not change access to the existing search endpoint. AI enhancement
  // only runs for requests carrying a valid existing LIBRIS JWT.
  const authorization = String(
    req.headers.authorization || ""
  );

  if (!authorization.startsWith("Bearer ")) {
    return next();
  }

  try {
    jwt.verify(
      authorization.split(" ")[1],
      process.env.JWT_SECRET
    );
  } catch {
    return next();
  }

  try {
    const result = await understandLibrarySearch(originalQuery);

    if (result.success && result.searchQuery) {
    req.librisOriginalQuery = originalQuery;
    req.librisAiSearchQuery = result.searchQuery;
    req.librisAiIntent = result.intent || "";
    req.query.query = result.searchQuery;

      console.log(
        `AI SEARCH: "${originalQuery}" -> "${result.searchQuery}"`
      );
    }
  } catch (error) {
    // AI is an enhancement only. Any AI failure falls through to the
    // exact existing search behavior without failing the request.
    console.warn(
      "AI SEARCH FALLBACK:",
      error?.message || error
    );
  }

  return next();
};
