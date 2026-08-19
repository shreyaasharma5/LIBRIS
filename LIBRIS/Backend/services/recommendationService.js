const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models";
const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const REQUEST_TIMEOUT_MS = 10000;
const CONTEXT_TIMEOUT_MS = 5000;

const safeString = (value) => (typeof value === "string" ? value.trim() : "");

const normalize = (value) =>
  safeString(value)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const STOP_WORDS = new Set([
  "a", "an", "the", "and", "or", "of", "to", "in", "on", "for",
  "with", "book", "books", "novel", "story", "about", "this", "that",
  "by", "from", "is", "are", "was", "were",
]);

const tokens = (value) =>
  normalize(value)
    .split(" ")
    .filter((token) => token.length > 2 && !STOP_WORDS.has(token));

const parseJson = (text) => {
  const clean = safeString(text);
  try {
    return JSON.parse(clean);
  } catch {}

  const start = clean.indexOf("{");
  const end = clean.lastIndexOf("}");

  if (start >= 0 && end > start) {
    return JSON.parse(clean.slice(start, end + 1));
  }

  throw new Error("Invalid Gemini recommendation JSON");
};

const fetchSearchedBookContext = async (searchedTitle) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), CONTEXT_TIMEOUT_MS);

  try {
    const url = new URL("https://openlibrary.org/search.json");
    url.searchParams.set("title", searchedTitle);
    url.searchParams.set("limit", "1");
    url.searchParams.set(
      "fields",
      "title,author_name,subject,first_publish_year,description"
    );

    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "User-Agent": "LIBRIS-Digital-Library/1.0",
      },
      redirect: "follow",
      signal: controller.signal,
    });

    if (!response.ok) return null;

    const data = await response.json();
    const item = Array.isArray(data?.docs) ? data.docs[0] : null;
    if (!item) return null;

    return {
      title: item.title || searchedTitle,
      author: Array.isArray(item.author_name) ? item.author_name[0] || "" : "",
      subjects: Array.isArray(item.subject) ? item.subject.slice(0, 20) : [],
      year: item.first_publish_year || null,
      description:
        typeof item.description === "string"
          ? item.description
          : Array.isArray(item.description)
            ? item.description.join(" ")
            : "",
    };
  } catch (error) {
    console.warn("BOOK CONTEXT LOOKUP FALLBACK:", error.message);
    return null;
  } finally {
    clearTimeout(timeout);
  }
};

const scoreFallbackCandidate = (book, context) => {
  const candidateText = normalize(
    [
      book.title,
      book.author,
      book.category,
      book.description,
      book.summary,
    ]
      .filter(Boolean)
      .join(" ")
  );

  const candidateTokens = new Set(tokens(candidateText));
  const contextText = normalize(
    [
      context?.title,
      context?.author,
      context?.subjects?.join(" "),
      context?.description,
    ]
      .filter(Boolean)
      .join(" ")
  );

  const contextTokens = tokens(contextText);
  let score = 0;

  for (const token of contextTokens) {
    if (candidateTokens.has(token)) score += 5;
  }

  if (context?.author && normalize(book.author) === normalize(context.author)) {
    score += 20;
  }

  return score + Number(book.rating || 0);
};

export const rankAvailableRecommendations = async (searchedTitle, availableBooks) => {
  const apiKey = safeString(process.env.GEMINI_API_KEY);
  const model = safeString(process.env.GEMINI_MODEL) || DEFAULT_MODEL;

  if (!searchedTitle || !availableBooks.length) return [];

  const candidates = availableBooks.map((book) => ({
    id: String(book._id),
    title: book.title,
    author: book.author,
    category: book.category,
    description: book.description || "",
    summary: book.summary || "",
  }));

  // External metadata is used only to understand the unavailable searched
  // title. It is NEVER used as a recommendation source.
  const searchedBookContext = await fetchSearchedBookContext(searchedTitle);

  if (!apiKey) {
    console.warn("GEMINI RECOMMENDATION: API key missing; using verified-book fallback");
    return getFallbackRecommendations(availableBooks, searchedBookContext);
  }

  const prompt = `You are the recommendation layer for LIBRIS.

The searched book is NOT available on LIBRIS. You may recommend ONLY books from the supplied candidate list. Never invent a title, author, URL, or ID. Every candidate has already been verified as fully readable inside LIBRIS.

Use the searched-book context to understand its genre, subjects, themes, audience, and reading goals. Then rank the best matching candidates.

IMPORTANT:
- Return 3 to 6 candidates whenever the candidate list contains reasonable alternatives.
- Do not return an empty list merely because there is not an exact genre match.
- Prefer meaningful thematic, subject, audience, tone, or reading-goal similarity.
- Every returned ID MUST exist in the candidate list.

Searched book:
${JSON.stringify(searchedBookContext || { title: searchedTitle })}

Verified LIBRIS candidates:
${JSON.stringify(candidates)}

Return ONLY JSON in this exact shape:
{"recommendedIds":["candidate-id"]}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(
      `${GEMINI_API_URL}/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [{ text: prompt }],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema: {
              type: "object",
              properties: {
                recommendedIds: {
                  type: "array",
                  items: { type: "string" },
                },
              },
              required: ["recommendedIds"],
            },
            maxOutputTokens: 256,
          },
        }),
        signal: controller.signal,
      }
    );

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      throw new Error(
        `Gemini returned ${response.status}${errorText ? `: ${errorText.slice(0, 180)}` : ""}`
      );
    }

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const parsed = parseJson(text);
    const validIds = new Set(candidates.map((candidate) => candidate.id));

    const ids = Array.isArray(parsed.recommendedIds)
      ? parsed.recommendedIds
          .map(String)
          .filter((id) => validIds.has(id))
          .slice(0, 6)
      : [];

    if (ids.length) return ids;

    console.warn("GEMINI RECOMMENDATION: no valid IDs returned; using verified-book fallback");
    return getFallbackRecommendations(availableBooks, searchedBookContext);
  } catch (error) {
    console.warn("GEMINI RECOMMENDATION FALLBACK:", error.message);
    return getFallbackRecommendations(availableBooks, searchedBookContext);
  } finally {
    clearTimeout(timeout);
  }
};

const getFallbackRecommendations = (availableBooks, context) => {
  return [...availableBooks]
    .sort(
      (a, b) =>
        scoreFallbackCandidate(b, context) -
        scoreFallbackCandidate(a, context)
    )
    .slice(0, 6)
    .map((book) => String(book._id));
};
