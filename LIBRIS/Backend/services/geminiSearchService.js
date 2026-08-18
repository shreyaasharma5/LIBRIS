const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models";
const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const REQUEST_TIMEOUT_MS = 7000;

const safeString = (value) =>
  typeof value === "string" ? value.trim() : "";

const extractJson = (text) => {
  const clean = safeString(text);

  if (!clean) {
    throw new Error("Gemini returned an empty response");
  }

  try {
    return JSON.parse(clean);
  } catch {
    const fenced = clean.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);

    if (fenced?.[1]) {
      return JSON.parse(fenced[1]);
    }

    const firstBrace = clean.indexOf("{");
    const lastBrace = clean.lastIndexOf("}");

    if (firstBrace >= 0 && lastBrace > firstBrace) {
      return JSON.parse(
        clean.slice(firstBrace, lastBrace + 1)
      );
    }

    throw new Error("Gemini returned invalid JSON");
  }
};

const normalizeResult = (result, originalQuery) => {
  const searchQuery = safeString(result?.searchQuery);
  const intent = safeString(result?.intent);

  if (!searchQuery) {
    return {
      success: false,
      searchQuery: originalQuery,
      intent: "",
    };
  }

  return {
    success: true,
    searchQuery: searchQuery.slice(0, 300),
    intent: intent.slice(0, 180),
  };
};

export const understandLibrarySearch = async (userQuery) => {
  const originalQuery = safeString(userQuery);
  const apiKey = safeString(process.env.GEMINI_API_KEY);
  const model =
    safeString(process.env.GEMINI_MODEL) || DEFAULT_MODEL;

  if (!originalQuery) {
    return {
      success: false,
      searchQuery: "",
      intent: "",
      reason: "empty-query",
    };
  }

  // Gemini is optional. If it is not configured, callers can immediately
  // continue with the existing LIBRIS search without any AI dependency.
  if (!apiKey) {
    return {
      success: false,
      searchQuery: originalQuery,
      intent: "",
      reason: "not-configured",
    };
  }

  const prompt = `You are the search-intelligence layer for LIBRIS, a digital library.

Your job is NOT to answer the user's question and NOT to invent books.
Your job is to understand the user's natural-language request and rewrite it
into a concise search query that works well with an existing library search
system that matches title, author, category, ISBN, and external book metadata.

Preserve important entities such as exact book titles and author names.
Extract useful concepts, genres, subjects, themes, difficulty level, mood,
and related terminology when the user describes them naturally.
For comparison or "similar to" requests, keep the named book/author and add
its likely genre/theme concepts.
Do not add unrelated topics.
Do not use conversational filler.
Do not claim that a particular book exists in the LIBRIS catalog.

Return ONLY valid JSON in exactly this shape:
{
  "searchQuery": "concise retrieval query",
  "intent": "short human-readable description of what the user wants"
}

User request:
${originalQuery}`;

  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    REQUEST_TIMEOUT_MS
  );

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
            maxOutputTokens: 256,
          },
        }),
        signal: controller.signal,
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Gemini returned ${response.status}: ${errorText.slice(0, 300)}`
      );
    }

    const data = await response.json();
    const text =
      data?.candidates?.[0]?.content?.parts?.[0]?.text || "";

    const parsed = extractJson(text);

    return normalizeResult(parsed, originalQuery);
  } catch (error) {
    const reason =
      error?.name === "AbortError"
        ? "timeout"
        : "request-failed";

    console.warn(`GEMINI SEARCH: ${reason}`, error?.message || error);

    return {
      success: false,
      searchQuery: originalQuery,
      intent: "",
      reason,
    };
  } finally {
    clearTimeout(timeout);
  }
};
