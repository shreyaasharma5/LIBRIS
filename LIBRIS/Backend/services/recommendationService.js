const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models";
const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const REQUEST_TIMEOUT_MS = 4000;

const safeString = (value) => (typeof value === "string" ? value.trim() : "");

const parseJson = (text) => {
  const clean = safeString(text);
  try { return JSON.parse(clean); } catch {}
  const start = clean.indexOf("{");
  const end = clean.lastIndexOf("}");
  if (start >= 0 && end > start) return JSON.parse(clean.slice(start, end + 1));
  throw new Error("Invalid Gemini recommendation JSON");
};

export const rankAvailableRecommendations = async (searchedTitle, availableBooks) => {
  const apiKey = safeString(process.env.GEMINI_API_KEY);
  const model = safeString(process.env.GEMINI_MODEL) || DEFAULT_MODEL;

  if (!apiKey || !searchedTitle || !availableBooks.length) return [];

  const candidates = availableBooks.map((book) => ({
    id: String(book._id),
    title: book.title,
    author: book.author,
    category: book.category,
    description: book.description || "",
    summary: book.summary || "",
  }));

  const prompt = `You are the recommendation layer for LIBRIS.\n\nA student searched for a book that is not currently available on LIBRIS. Select alternatives ONLY from the supplied candidate list. Never invent a title or ID. Prefer the same genre, subject, themes, reading goal, or audience. If none of the candidates are meaningfully similar, return an empty list.\n\nSearched book: ${searchedTitle}\n\nCandidates:\n${JSON.stringify(candidates)}\n\nReturn ONLY JSON in this exact shape:\n{"recommendedIds":["candidate-id"]}\nReturn at most 6 IDs and only IDs that appear in the candidate list.`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${GEMINI_API_URL}/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: {
            type: "object",
            properties: {
              recommendedIds: { type: "array", items: { type: "string" } },
            },
            required: ["recommendedIds"],
          },
          maxOutputTokens: 256,
        },
      }),
      signal: controller.signal,
    });

    if (!response.ok) throw new Error(`Gemini returned ${response.status}`);
    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const parsed = parseJson(text);
    const validIds = new Set(candidates.map((candidate) => candidate.id));

    return Array.isArray(parsed.recommendedIds)
      ? parsed.recommendedIds.filter((id) => validIds.has(String(id))).slice(0, 6)
      : [];
  } catch (error) {
    console.warn("GEMINI RECOMMENDATION FALLBACK:", error.message);
    return [];
  } finally {
    clearTimeout(timeout);
  }
};
