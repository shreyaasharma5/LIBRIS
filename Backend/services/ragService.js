const STOP_WORDS = new Set([
  "the", "and", "that", "this", "with", "from", "have", "what", "when", "where",
  "which", "would", "could", "should", "about", "there", "their", "your", "into",
  "than", "then", "them", "they", "were", "been", "will", "just", "like", "does",
  "explain", "please", "give", "tell", "make", "more", "very", "also", "only",
]);

const normalize = (value) =>
  String(value || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\\u0300-\\u036f]/g, "")
    .replace(/[^a-z0-9\\s]/g, " ")
    .replace(/\\s+/g, " ")
    .trim();

const tokens = (value) =>
  normalize(value)
    .split(" ")
    .filter((token) => token.length > 2 && !STOP_WORDS.has(token));

export const splitIntoChunks = (content, size = 1800, overlap = 250) => {
  const text = String(content || "").trim();
  if (!text) return [];

  const chunks = [];
  let start = 0;

  while (start < text.length) {
    const end = Math.min(text.length, start + size);
    const chunk = text.slice(start, end).trim();
    if (chunk) chunks.push(chunk);
    if (end >= text.length) break;
    start = Math.max(end - overlap, start + 1);
  }

  return chunks;
};

export const retrieveRelevantChunks = (content, query, limit = 4) => {
  const chunks = splitIntoChunks(content);
  const queryTokens = tokens(query);

  if (!chunks.length) return [];
  if (!queryTokens.length) return chunks.slice(0, limit);

  const scored = chunks.map((chunk, index) => {
    const chunkTokens = tokens(chunk);
    const counts = new Map();
    for (const token of chunkTokens) counts.set(token, (counts.get(token) || 0) + 1);

    let score = 0;
    for (const token of queryTokens) {
      if (counts.has(token)) score += 1 + Math.min(3, counts.get(token) - 1) * 0.25;
    }

    return { chunk, index, score };
  });

  const relevant = scored
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return (relevant.length ? relevant : scored.slice(0, limit)).map((item) => item.chunk);
};

const extractGeminiText = (data) =>
  data?.candidates?.[0]?.content?.parts?.map((part) => part?.text || "").join("").trim() || "";

export const generateGroundedAnswer = async ({ question, context, bookTitle, mode = "explain" }) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not configured on the backend.");

  const model = process.env.GEMINI_MODEL || process.env.AI_MODEL || "gemini-2.5-flash";
  const retrieved = retrieveRelevantChunks(context, question, mode === "summary" ? 6 : 4);

  if (!retrieved.length) throw new Error("No reading context was available for this request.");

  const task =
    mode === "summary"
      ? "Summarize the supplied reading context clearly and faithfully."
      : mode === "vocabulary"
        ? "Explain the important word or phrase in simple language, using the supplied reading context."
        : mode === "simplify"
          ? "Rewrite the relevant idea in simpler language while preserving its meaning."
          : "Answer the user's question using the supplied reading context. Explain clearly and avoid adding unsupported facts.";

  const prompt = `You are LIBRIS Smart Reading Assistant.\n\nBook: ${bookTitle || "Unknown book"}\nTask: ${task}\n\nImportant rule: Ground the response in the retrieved reading context. If the context does not contain enough information, say so instead of inventing an answer.\n\nRetrieved reading context:\n${retrieved.map((chunk, i) => `--- Context ${i + 1} ---\n${chunk}`).join("\n\n")}\n\nUser request: ${question}\n\nRespond naturally, clearly, and concisely.`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 700 },
      }),
    }
  );

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    throw new Error(`Gemini returned ${response.status}${errorText ? `: ${errorText.slice(0, 240)}` : ""}`);
  }

  const data = await response.json();
  const answer = extractGeminiText(data);
  if (!answer) throw new Error("The AI returned an empty response.");

  return {
    answer,
    retrievedChunks: retrieved.length,
    model,
    mode,
  };
};
