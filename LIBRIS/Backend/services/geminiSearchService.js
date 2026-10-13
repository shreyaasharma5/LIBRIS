const GEMINI_API_URL =
  "https://generativelanguage.googleapis.com/v1beta/models";

const DEFAULT_MODEL = "gemini-3.5-flash-lite";

const REQUEST_TIMEOUT_MS = 3500;

/*
=========================================================
LIBRIS SMART SEARCH INTELLIGENCE
=========================================================

IMPORTANT SEARCH PRINCIPLE

Search understanding must PRESERVE the user's intent.

Examples:

"science books"
    -> science

"science fiction"
    -> science fiction

"science books for beginners"
    -> science beginner

"machine learning"
    -> machine learning

"machine learning from scratch"
    -> machine learning beginner

"beginner psychology book"
    -> psychology beginner

We must NOT turn:

science
into:
science physics chemistry biology astronomy

Search relevance is handled by the search engine.

Gemini only helps understand the request.

It must never invent broad neighbouring subjects.
=========================================================
*/


/*
=========================================================
BASIC HELPERS
=========================================================
*/

const safeString = (value) =>
  typeof value === "string"
    ? value.trim()
    : "";

const normalizeText = (value = "") =>
  String(value)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const unique = (values = []) =>
  [...new Set(values.filter(Boolean))];


/*
=========================================================
JSON EXTRACTION
=========================================================
*/

const extractJson = (text) => {
  const clean = safeString(text);

  if (!clean) {
    throw new Error(
      "Gemini returned an empty response"
    );
  }

  try {
    return JSON.parse(clean);
  } catch {
    const fenced = clean.match(
      /```(?:json)?\s*([\s\S]*?)\s*```/i
    );

    if (fenced?.[1]) {
      return JSON.parse(fenced[1]);
    }

    const firstBrace =
      clean.indexOf("{");

    const lastBrace =
      clean.lastIndexOf("}");

    if (
      firstBrace >= 0 &&
      lastBrace > firstBrace
    ) {
      return JSON.parse(
        clean.slice(
          firstBrace,
          lastBrace + 1
        )
      );
    }

    throw new Error(
      "Gemini returned invalid JSON"
    );
  }
};


/*
=========================================================
RESULT NORMALIZATION
=========================================================
*/

const normalizeResult = (
  result,
  originalQuery
) => {
  const searchQuery =
    safeString(result?.searchQuery);

  const intent =
    safeString(result?.intent);

  if (!searchQuery) {
    return {
      success: false,
      searchQuery: originalQuery,
      intent: "",
    };
  }

  return {
    success: true,

    searchQuery:
      searchQuery.slice(0, 300),

    intent:
      intent.slice(0, 180),
  };
};


/*
=========================================================
EXACT CONCEPT DETECTION
=========================================================

These are SEARCH concepts.

Unlike the previous implementation, related
subjects are NOT automatically added.

For example:

Machine Learning
does NOT automatically become:

Machine Learning
Data Science
Statistics

because that causes search drift.

A recommendation system may use related subjects later.

SEARCH should stay faithful to the user's query.
=========================================================
*/

const CONCEPT_RULES = [
  {
    canonical: "science fiction",

    keywords: [
      "science fiction",
      "sci fi",
      "sci-fi",
      "scifi",
      "speculative fiction",
    ],
  },

  {
    canonical: "artificial intelligence",

    keywords: [
      "artificial intelligence",
      "artificial-intelligence",
    ],
  },

  {
    canonical: "machine learning",

    keywords: [
      "machine learning",
      "machine-learning",
    ],
  },

  {
    canonical: "data science",

    keywords: [
      "data science",
      "data-science",
      "data analysis",
      "data analytics",
    ],
  },

  {
    canonical: "computer science",

    keywords: [
      "computer science",
      "computing",
    ],
  },

  {
    canonical: "programming",

    keywords: [
      "programming",
      "programmer",
      "coding",
      "software development",
      "computer programming",
    ],
  },

  {
    canonical: "python",

    keywords: [
      "python",
      "python programming",
    ],
  },

  {
    canonical: "statistics",

    keywords: [
      "statistics",
      "statistical",
      "probability",
    ],
  },

  {
    canonical: "mathematics",

    keywords: [
      "mathematics",
      "math",
      "algebra",
      "calculus",
      "trigonometry",
      "linear algebra",
      "geometry",
    ],
  },

  {
    canonical: "psychology",

    keywords: [
      "psychology",
      "psychological",
    ],
  },

  {
    canonical: "human behavior",

    keywords: [
      "human behavior",
      "human behaviour",
      "human mind",
      "cognitive psychology",
    ],
  },

  {
    canonical: "history",

    keywords: [
      "history",
      "historical",
      "civilization",
      "civilisation",
      "world history",
      "ancient history",
      "modern history",
    ],
  },

  {
    canonical: "philosophy",

    keywords: [
      "philosophy",
      "philosophical",
      "ethics",
      "existentialism",
      "existential",
      "logic",
    ],
  },

  {
    canonical: "business",

    keywords: [
      "business",
      "entrepreneur",
      "entrepreneurship",
      "marketing",
    ],
  },

  {
    canonical: "management",

    keywords: [
      "management",
      "leadership",
    ],
  },

  {
    canonical: "economics",

    keywords: [
      "economics",
      "economic",
      "microeconomics",
      "macroeconomics",
    ],
  },

  {
    canonical: "biology",

    keywords: [
      "biology",
      "biological",
      "life science",
      "life sciences",
    ],
  },

  {
    canonical: "chemistry",

    keywords: [
      "chemistry",
      "chemical",
    ],
  },

  {
    canonical: "astronomy",

    keywords: [
      "astronomy",
      "astrophysics",
      "space science",
    ],
  },

  {
    canonical: "physics",

    keywords: [
      "physics",
      "physical science",
    ],
  },

  {
    canonical: "education",

    keywords: [
      "education",
      "educational",
    ],
  },
];


/*
=========================================================
DIFFICULTY
=========================================================
*/

const DIFFICULTY_RULES = [
  {
    level: "beginner",

    keywords: [
      "beginner",
      "beginners",
      "beginner friendly",
      "beginner-friendly",
      "from scratch",
      "start from scratch",
      "basic",
      "basics",
      "easy",
      "easy to understand",
      "introductory",
      "introduction",
      "fundamentals",
    ],
  },

  {
    level: "intermediate",

    keywords: [
      "intermediate",
      "next level",
      "moderate",
    ],
  },

  {
    level: "advanced",

    keywords: [
      "advanced",
      "expert",
      "deep dive",
      "deep-dive",
      "in depth",
      "in-depth",
    ],
  },
];

const detectDifficulty = (text) => {
  const normalized =
    normalizeText(text);

  for (const rule of DIFFICULTY_RULES) {
    if (
      rule.keywords.some(
        (keyword) =>
          normalized.includes(
            normalizeText(keyword)
          )
      )
    ) {
      return rule.level;
    }
  }

  return "";
};


/*
=========================================================
MOOD / READING STYLE
=========================================================
*/

const MOOD_RULES = [
  {
    name: "dark",

    keywords: [
      "dark",
      "darker",
      "dark atmosphere",
      "gothic",
      "grim",
    ],
  },

  {
    name: "philosophical",

    keywords: [
      "philosophical",
      "thought provoking",
      "thought-provoking",
      "deep thinking",
      "existential",
    ],
  },

  {
    name: "romantic",

    keywords: [
      "romantic",
      "romance",
      "love story",
    ],
  },

  {
    name: "mystery",

    keywords: [
      "mystery",
      "mysterious",
      "detective",
      "crime",
    ],
  },

  {
    name: "adventure",

    keywords: [
      "adventure",
      "adventurous",
    ],
  },

  {
    name: "funny",

    keywords: [
      "funny",
      "humorous",
      "comedy",
    ],
  },
];

const detectMoods = (text) => {
  const normalized =
    normalizeText(text);

  return MOOD_RULES
    .filter((rule) =>
      rule.keywords.some(
        (keyword) =>
          normalized.includes(
            normalizeText(keyword)
          )
      )
    )
    .map((rule) => rule.name);
};


/*
=========================================================
SEARCH FILLER
=========================================================
*/

const STOP_PHRASES = [
  "i want to learn",
  "i want to read",
  "i want",
  "i would like to learn",
  "i would like",
  "please find",
  "find me",
  "show me",
  "give me",
  "recommend me",
  "recommend",
  "looking for",
  "i am looking for",
  "i'm looking for",
  "something about",
  "books about",
  "book about",
  "resources about",
  "resources for",
  "i need",
  "i need a",
  "i need some",
  "from scratch",
  "for beginners",
  "beginner friendly",
  "beginner friendly book",
  "beginner-friendly",
  "beginner-friendly book",
  "easy to understand",
];


/*
=========================================================
REMOVE FILLER
=========================================================
*/

const cleanSearchText = (text) => {
  let result =
    String(text || "");

  for (const phrase of STOP_PHRASES) {
    result = result.replace(
      new RegExp(
        phrase.replace(
          /[.*+?^${}()|[\]\\]/g,
          "\\$&"
        ),
        "gi"
      ),
      " "
    );
  }

  return result
    .replace(/\s+/g, " ")
    .trim();
};


/*
=========================================================
EXACT CONCEPT EXTRACTION
=========================================================
*/

const detectConcepts = (originalQuery) => {
  const normalized =
    normalizeText(originalQuery);

  const matches = [];

  for (const rule of CONCEPT_RULES) {
    const matched =
      rule.keywords.some((keyword) =>
        normalized.includes(
          normalizeText(keyword)
        )
      );

    if (matched) {
      matches.push(rule.canonical);
    }
  }

  /*
  Preserve the most specific concept.

  Example:

  "science fiction"

  should remain:

  science fiction

  We don't want a separate "science" concept
  to weaken it.
  */

  if (
    matches.includes("science fiction")
  ) {
    return ["science fiction"];
  }

  return unique(matches);
};


/*
=========================================================
LOCAL INTELLIGENCE
=========================================================
*/

const buildLocalUnderstanding = (
  originalQuery
) => {
  const cleanOriginal =
    cleanSearchText(
      originalQuery
    );

  const concepts =
    detectConcepts(
      originalQuery
    );

  const normalized =
    normalizeText(
      originalQuery
    );

  const difficulty =
    detectDifficulty(
      normalized
    );

  const moods =
    detectMoods(
      normalized
    );

  /*
  -------------------------------------------------------
  PRIMARY SEARCH QUERY
  -------------------------------------------------------

  Known concept:
      use ONLY the exact concept.

  Unknown concept:
      preserve the cleaned user query.

  This prevents broad AI expansion.
  -------------------------------------------------------
  */

  let searchQuery = "";

  if (concepts.length) {
    searchQuery =
      concepts.join(" ");
  } else {
    searchQuery =
      cleanOriginal;
  }

  /*
  Difficulty is useful retrieval metadata.
  */

  if (difficulty) {
    searchQuery +=
      ` ${difficulty}`;
  }

  /*
  Mood is only added when the user explicitly
  asks for that type of reading.
  */

  if (moods.length) {
    searchQuery +=
      ` ${moods.join(" ")}`;
  }

  searchQuery =
    searchQuery
      .replace(/\s+/g, " ")
      .trim();

  /*
  -------------------------------------------------------
  INTENT
  -------------------------------------------------------
  */

  let intent = "";

  if (concepts.length) {
    intent =
      `Searching for ${concepts.join(
        ", "
      )} resources`;
  } else {
    intent =
      `Searching LIBRIS resources for "${originalQuery}"`;
  }

  if (difficulty) {
    intent +=
      ` at ${difficulty} level`;
  }

  if (moods.length) {
    intent +=
      ` with ${moods.join(
        ", "
      )} characteristics`;
  }

  return {
    success: true,

    searchQuery:
      searchQuery.slice(0, 300),

    intent:
      intent.slice(0, 180),

    source: "local",
  };
};


/*
=========================================================
GEMINI REQUEST
=========================================================

Gemini is explicitly instructed NOT to broaden
the user's query.

It should preserve the smallest useful concept
that represents what the user actually asked for.
=========================================================
*/

const askGemini = async (
  originalQuery,
  apiKey,
  model
) => {
  const prompt = `
You are the search-intelligence layer for LIBRIS.

Your ONLY job is to understand the user's search request
for an existing catalogue.

You are NOT a recommendation engine.

You are NOT allowed to broaden the subject.

You are NOT allowed to add related subjects.

You are NOT allowed to invent categories.

You are NOT allowed to recommend books.

Preserve the user's exact search intent.

IMPORTANT:

If the user says:

"science books"

return:

{
  "searchQuery": "science",
  "intent": "Searching for science resources"
}

Do NOT return:

"Science Physics Chemistry Biology Astronomy"

If the user says:

"science fiction"

return:

{
  "searchQuery": "science fiction",
  "intent": "Searching for science fiction resources"
}

Do NOT reduce it to:

"science"

If the user says:

"science books for beginners"

return:

{
  "searchQuery": "science beginner",
  "intent": "Searching for beginner science resources"
}

If the user says:

"machine learning"

return:

{
  "searchQuery": "machine learning",
  "intent": "Searching for machine learning resources"
}

If the user says:

"I want to learn machine learning from scratch"

return:

{
  "searchQuery": "machine learning beginner",
  "intent": "Searching for beginner machine learning resources"
}

If the user says:

"beginner psychology book"

return:

{
  "searchQuery": "psychology beginner",
  "intent": "Searching for beginner psychology resources"
}

RULES:

1. Preserve multi-word concepts.
2. Never replace a specific concept with a broader concept.
3. Never add neighbouring subjects.
4. Remove conversational filler.
5. Preserve explicit difficulty.
6. Preserve explicit mood or genre when relevant.
7. Do not use popularity to decide relevance.
8. Do not invent resources.
9. Return ONLY valid JSON.

User request:
${originalQuery}
`;

  const controller =
    new AbortController();

  const timeout =
    setTimeout(
      () =>
        controller.abort(),
      REQUEST_TIMEOUT_MS
    );

  try {
    const response =
      await fetch(
        `${GEMINI_API_URL}/${encodeURIComponent(
          model
        )}:generateContent`,
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",

            "x-goog-api-key":
              apiKey,
          },

          body: JSON.stringify({
            contents: [
              {
                role: "user",

                parts: [
                  {
                    text: prompt,
                  },
                ],
              },
            ],

            generationConfig: {
              responseMimeType:
                "application/json",

              maxOutputTokens: 256,
            },
          }),

          signal:
            controller.signal,
        }
      );

    if (!response.ok) {
      const errorText =
        await response.text();

      throw new Error(
        `Gemini returned ${response.status}: ${errorText.slice(
          0,
          300
        )}`
      );
    }

    const data =
      await response.json();

    const text =
      data?.candidates?.[0]
        ?.content?.parts?.[0]
        ?.text || "";

    return normalizeResult(
      extractJson(text),
      originalQuery
    );
  } finally {
    clearTimeout(timeout);
  }
};


/*
=========================================================
VALIDATE GEMINI OUTPUT
=========================================================

Even if Gemini ignores the instruction and produces
something broad, LIBRIS will not blindly trust it.

We compare the AI result against locally detected
concepts.

This gives us a deterministic safety layer.
=========================================================
*/

const validateGeminiResult = (
  geminiResult,
  originalQuery
) => {
  if (
    !geminiResult?.success ||
    !geminiResult?.searchQuery
  ) {
    return null;
  }

  const local =
    buildLocalUnderstanding(
      originalQuery
    );

  const localConcepts =
    detectConcepts(
      originalQuery
    );

  /*
  If we know the exact concept locally,
  the AI cannot override it with a broader query.
  */

  if (localConcepts.length) {
    const aiNormalized =
      normalizeText(
        geminiResult.searchQuery
      );

    /*
    Specific multi-word concepts must remain intact.
    */

    for (const concept of localConcepts) {
      if (
        !aiNormalized.includes(
          normalizeText(concept)
        )
      ) {
        return {
          ...local,
          source: "local-safety",
        };
      }
    }

    /*
    Reject suspiciously broad AI expansion.

    Example:

    user:
      science

    AI:
      science physics chemistry biology astronomy

    The local deterministic result wins.
    */

    const aiTokens =
      aiNormalized
        .split(" ")
        .filter(Boolean);

    const localTokens =
      normalizeText(
        localConcepts.join(" ")
      )
        .split(" ")
        .filter(Boolean);

    if (
      aiTokens.length >
      localTokens.length + 3
    ) {
      return {
        ...local,
        source: "local-safety",
      };
    }
  }

  return {
    ...geminiResult,
    source: "gemini",
  };
};


/*
=========================================================
PUBLIC API
=========================================================
*/

export const understandLibrarySearch =
  async (userQuery) => {
    const originalQuery =
      safeString(userQuery);

    if (!originalQuery) {
      return {
        success: false,

        searchQuery: "",

        intent: "",

        reason: "empty-query",

        source: "local",
      };
    }

    /*
    -----------------------------------------------------
    FIRST: GEMINI
    -----------------------------------------------------
    */

    const apiKey =
      safeString(
        process.env.GEMINI_API_KEY
      );

    const model =
      safeString(
        process.env.GEMINI_MODEL
      ) || DEFAULT_MODEL;

    if (apiKey) {
      try {
        const geminiResult =
          await askGemini(
            originalQuery,
            apiKey,
            model
          );

        const validated =
          validateGeminiResult(
            geminiResult,
            originalQuery
          );

        if (
          validated?.success &&
          validated?.searchQuery
        ) {
          console.log(
            `SMART SEARCH UNDERSTANDING: "${originalQuery}" -> "${validated.searchQuery}" [${validated.source}]`
          );

          return validated;
        }
      } catch (error) {
        const reason =
          error?.name ===
          "AbortError"
            ? "timeout"
            : "request-failed";

        console.warn(
          `GEMINI SEARCH: ${reason}`,
          error?.message ||
            error
        );
      }
    }

    /*
    -----------------------------------------------------
    SECOND: LOCAL FALLBACK
    -----------------------------------------------------
    */

    const localResult =
      buildLocalUnderstanding(
        originalQuery
      );

    console.log(
      `LOCAL SMART SEARCH: "${originalQuery}" -> "${localResult.searchQuery}"`
    );

    return {
      ...localResult,

      reason: apiKey
        ? "gemini-fallback"
        : "not-configured",
    };
  };