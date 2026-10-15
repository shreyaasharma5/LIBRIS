import Book from "../models/book.js";
import { searchGutenberg } from "../services/legalBookSourceService.js";
import { verifyBookAccess } from "../services/accessVerificationService.js";
import { understandLibrarySearch } from "../services/geminiSearchService.js";

const VERIFY_LIMIT = 20;
const LOCAL_CANDIDATE_LIMIT = 60;
const GUTENBERG_LIMIT = 20;

/* -------------------------------------------------------------------------- */
/* TEXT NORMALIZATION                                                         */
/* -------------------------------------------------------------------------- */

const normalize = (value) =>
  String(value || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const tokenize = (value) =>
  normalize(value)
    .split(" ")
    .filter((word) => word.length > 1);

// Match complete words/phrases only; substring matching made "ai" match "fairy".
const containsTerm = (text, term) => {
  const haystack = normalize(text);
  const needle = normalize(term);
  if (!haystack || !needle) return false;
  return (` ${haystack} `).includes(` ${needle} `);
};

const unique = (values) =>
  [...new Set(values.filter(Boolean))];

/* -------------------------------------------------------------------------- */
/* EXTERNAL METADATA DISCOVERY                                                */
/* -------------------------------------------------------------------------- */

const fetchJson = async (url, timeoutMs = 4500) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
};

const searchExternalMetadata = async (queries) => {
  const queryList = unique(
    (Array.isArray(queries) ? queries : [queries])
      .map((value) => String(value || "").trim())
      .filter(Boolean)
  ).slice(0, 3);

  const batches = await Promise.all(
    queryList.map(async (query) => {
      const encoded = encodeURIComponent(query);
      const [google, openLibrary] = await Promise.all([
        fetchJson(`https://www.googleapis.com/books/v1/volumes?q=${encoded}&maxResults=15&printType=books`),
        fetchJson(`https://openlibrary.org/search.json?q=${encoded}&limit=15`),
      ]);

      const googleBooks = (google?.items || []).map((item) => {
        const info = item.volumeInfo || {};
        const access = item.accessInfo || {};
        const previewUrl = info.previewLink || null;
        const webReaderLink = access.webReaderLink || null;
        const readUrl = access.viewability === "ALL_PAGES" ? (webReaderLink || previewUrl) : null;
        return {
          _id: `google-books:${item.id}`, source: "google-books", sourceId: item.id,
          provider: "Google Books", title: info.title || "Untitled",
          author: (info.authors || []).join(", ") || "Unknown author",
          description: info.description || "", category: (info.categories || []).join(" "),
          subjects: info.categories || [],
          isbn: (info.industryIdentifiers || []).map((x) => x.identifier).join(", "),
          yearOfPublication: info.publishedDate || "", language: info.language || "",
          pageCount: info.pageCount || null, rating: info.averageRating || null,
          coverImageUrl: info.imageLinks?.thumbnail?.replace("http://", "https://") || null,
          infoUrl: info.infoLink || `https://books.google.com/books?id=${encodeURIComponent(item.id)}`,
          previewUrl, readUrl,
          accessStatus: readUrl ? "full-read" : (previewUrl ? "preview" : "unverified"),
          availability: readUrl ? "online" : (previewUrl ? "preview" : "unverified"),
          accessSources: [{ name: "Google Books", url: info.infoLink || `https://books.google.com/books?id=${encodeURIComponent(item.id)}`, type: readUrl ? "full-read" : (previewUrl ? "preview" : "metadata") }],
          platformReadable: Boolean(readUrl), onlineAvailable: Boolean(readUrl),
        };
      });

      const openBooks = (openLibrary?.docs || []).map((item) => {
        const key = item.key || "";
        const infoUrl = key ? `https://openlibrary.org${key}` : null;
        const cover = item.cover_i ? `https://covers.openlibrary.org/b/id/${item.cover_i}-M.jpg` : null;
        return {
          _id: `open-library:${key || `${normalize(item.title)}-${(item.author_name || []).join("-")}`}`,
          source: "open-library", sourceId: key, provider: "Open Library",
          title: item.title || "Untitled",
          author: (item.author_name || []).slice(0, 3).join(", ") || "Unknown author",
          description: "", category: (item.subject || []).slice(0, 8).join(" "),
          subjects: (item.subject || []).slice(0, 12),
          isbn: (item.isbn || []).slice(0, 3).join(", "),
          yearOfPublication: item.first_publish_year || "",
          language: (item.language || []).slice(0, 3).join(", "),
          pageCount: null, rating: null, coverImageUrl: cover, infoUrl,
          previewUrl: null, readUrl: null, accessStatus: "unverified",
          availability: "unverified",
          accessSources: infoUrl ? [{ name: "Open Library", url: infoUrl, type: "metadata" }] : [],
          platformReadable: false, onlineAvailable: false,
        };
      });

      return [...googleBooks, ...openBooks];
    })
  );

  return uniqueBooks(batches.flat());
};

/* -------------------------------------------------------------------------- */
/* SEARCH STOP WORDS                                                          */
/* -------------------------------------------------------------------------- */

const SEARCH_STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "and",
  "or",
  "of",
  "to",
  "in",
  "on",
  "for",
  "with",
  "from",
  "about",
  "book",
  "books",
  "resource",
  "resources",
  "find",
  "me",
  "show",
  "give",
  "want",
  "would",
  "like",
  "looking",
  "please",
  "something",
  "read",
  "reading",
  "learn",
  "learning",
  "get",
  "some",
]);

const meaningfulTokens = (value) =>
  tokenize(value).filter(
    (token) =>
      !SEARCH_STOP_WORDS.has(token)
  );

/* -------------------------------------------------------------------------- */
/* QUERY INTENT SIGNALS                                                        */
/* -------------------------------------------------------------------------- */

const QUERY_ALIASES = {
  "science fiction": [
    "science fiction",
    "sci fi",
    "scifi",
    "speculative fiction",
  ],

  psychology: [
    "psychology",
    "psychological",
    "human behavior",
    "human mind",
    "cognitive",
  ],

  philosophy: [
    "philosophy",
    "philosophical",
    "ethics",
    "existential",
    "existentialism",
  ],

  history: [
    "history",
    "historical",
    "world history",
    "ancient history",
    "modern history",
  ],

  horror: [
    "horror",
    "scary",
    "frightening",
    "terror",
  ],

  gothic: [
    "gothic",
    "dark atmosphere",
    "dark fiction",
  ],

  romance: [
    "romance",
    "romantic",
    "love story",
  ],

  mystery: [
    "mystery",
    "detective",
    "crime",
    "investigation",
  ],

  fantasy: [
    "fantasy",
    "magical",
    "magic",
  ],

  adventure: [
    "adventure",
    "adventurous",
  ],

  artificialIntelligence: [
    "artificial intelligence",
    "ai",
  ],

  machineLearning: [
    "machine learning",
    "ml",
  ],

  dataScience: [
    "data science",
    "data analysis",
    "data analytics",
  ],

  programming: [
    "programming",
    "coding",
    "software development",
    "computer programming",
  ],

  python: [
    "python",
    "python programming",
  ],

  statistics: [
    "statistics",
    "statistical",
    "probability",
  ],

  mathematics: [
    "mathematics",
    "math",
    "algebra",
    "calculus",
    "geometry",
  ],
};

const DIFFICULTY_SIGNALS = {
  beginner: [
    "beginner",
    "beginners",
    "beginner friendly",
    "easy",
    "easy to understand",
    "from scratch",
    "introductory",
    "introduction",
    "basics",
  ],

  intermediate: [
    "intermediate",
    "moderate",
  ],

  advanced: [
    "advanced",
    "expert",
    "deep dive",
    "in depth",
  ],
};

const MOOD_SIGNALS = {
  dark: [
    "dark",
    "darker",
    "dark atmosphere",
    "gothic",
    "grim",
  ],

  philosophical: [
    "philosophical",
    "thought provoking",
    "deep thinking",
    "existential",
  ],

  romantic: [
    "romantic",
    "romance",
    "love story",
  ],

  mystery: [
    "mystery",
    "mysterious",
    "detective",
  ],

  adventure: [
    "adventure",
    "adventurous",
  ],

  funny: [
    "funny",
    "humorous",
    "comedy",
  ],
};

/* -------------------------------------------------------------------------- */
/* SIGNAL EXTRACTION                                                          */
/* -------------------------------------------------------------------------- */

const containsPhrase = (
  normalizedText,
  phrase
) => containsTerm(normalizedText, phrase);

const detectSignals = (query) => {
  const normalized = normalize(query);

  const domains = [];

  for (const [domain, aliases] of Object.entries(
    QUERY_ALIASES
  )) {
    if (
      aliases.some((alias) =>
        containsPhrase(
          normalized,
          alias
        )
      )
    ) {
      domains.push(domain);
    }
  }

  const difficulties = [];

  for (const [level, aliases] of Object.entries(
    DIFFICULTY_SIGNALS
  )) {
    if (
      aliases.some((alias) =>
        containsPhrase(
          normalized,
          alias
        )
      )
    ) {
      difficulties.push(level);
    }
  }

  const moods = [];

  for (const [mood, aliases] of Object.entries(
    MOOD_SIGNALS
  )) {
    if (
      aliases.some((alias) =>
        containsPhrase(
          normalized,
          alias
        )
      )
    ) {
      moods.push(mood);
    }
  }

  return {
    normalized,
    domains,
    difficulties,
    moods,
    tokens: meaningfulTokens(query),
  };
};

/* -------------------------------------------------------------------------- */
/* RESOURCE TEXT                                                              */
/* -------------------------------------------------------------------------- */

const getBookFields = (book) => ({
  title: normalize(book?.title),
  author: normalize(book?.author),
  category: normalize(book?.category),

  description: normalize(
    book?.description
  ),

  summary: normalize(
    book?.summary
  ),

  topics: normalize(
    Array.isArray(book?.topics)
      ? book.topics.join(" ")
      : ""
  ),

  subjects: normalize(
    Array.isArray(book?.subjects)
      ? book.subjects.join(" ")
      : ""
  ),

  themes: normalize(
    Array.isArray(book?.themes)
      ? book.themes.join(" ")
      : ""
  ),

  skills: normalize(
    Array.isArray(book?.skills)
      ? book.skills.join(" ")
      : ""
  ),

  targetAudience: normalize(
    Array.isArray(
      book?.targetAudience
    )
      ? book.targetAudience.join(" ")
      : ""
  ),

  prerequisites: normalize(
    Array.isArray(
      book?.prerequisites
    )
      ? book.prerequisites.join(" ")
      : ""
  ),
});

/* -------------------------------------------------------------------------- */
/* HARD QUERY PHRASE MATCHING                                                 */
/* -------------------------------------------------------------------------- */

const hasExactPhrase = (
  bookText,
  phrase
) =>
  Boolean(
    phrase &&
      bookText.includes(
        normalize(phrase)
      )
  );

/* -------------------------------------------------------------------------- */
/* SEARCH RELEVANCE SCORE                                                     */
/* -------------------------------------------------------------------------- */

const scoreBook = (
  book,
  originalQuery,
  interpretedQuery = "",
  signals = {}
) => {
  const fields = getBookFields(book);

  const title = fields.title;
  const author = fields.author;
  const category = fields.category;
  const description = fields.description;
  const summary = fields.summary;
  const topics = fields.topics;
  const subjects = fields.subjects;
  const themes = fields.themes;
  const skills = fields.skills;
  const audience = fields.targetAudience;

  const queryNormalized =
    normalize(originalQuery);

  const originalTokens =
    meaningfulTokens(
      originalQuery
    );

  const interpretedTokens =
    meaningfulTokens(
      interpretedQuery
    );

  const allQueryTokens = unique([
    ...originalTokens,
    ...interpretedTokens,
  ]);

  if (!allQueryTokens.length) {
    return 0;
  }

  let score = 0;

  /* ---------------------------------------------------------------------- */
  /* EXACT QUERY                                                             */
  /* ---------------------------------------------------------------------- */

  if (
    title === queryNormalized
  ) {
    score += 300;
  }

  if (
    hasExactPhrase(
      title,
      queryNormalized
    )
  ) {
    score += 160;
  }

  if (
    hasExactPhrase(
      category,
      queryNormalized
    )
  ) {
    score += 100;
  }

  if (
    hasExactPhrase(
      topics,
      queryNormalized
    )
  ) {
    score += 100;
  }

  if (
    hasExactPhrase(
      subjects,
      queryNormalized
    )
  ) {
    score += 90;
  }

  /* ---------------------------------------------------------------------- */
  /* ORIGINAL QUERY TOKENS                                                   */
  /* ---------------------------------------------------------------------- */

  let matchedOriginalTokens = 0;

  for (const token of originalTokens) {
    let matched = false;

    if (containsTerm(title, token)) {
      score += 45;
      matched = true;
    }

    if (containsTerm(author, token)) {
      score += 20;
      matched = true;
    }

    if (containsTerm(category, token)) {
      score += 32;
      matched = true;
    }

    if (containsTerm(topics, token)) {
      score += 35;
      matched = true;
    }

    if (containsTerm(subjects, token)) {
      score += 32;
      matched = true;
    }

    if (containsTerm(themes, token)) {
      score += 28;
      matched = true;
    }

    if (containsTerm(skills, token)) {
      score += 18;
      matched = true;
    }

    if (containsTerm(description, token)) {
      score += 8;
      matched = true;
    }

    if (containsTerm(summary, token)) {
      score += 8;
      matched = true;
    }

    if (matched) {
      matchedOriginalTokens += 1;
    }
  }

  /* ---------------------------------------------------------------------- */
  /* INTERPRETED QUERY TOKENS                                                */
  /* ---------------------------------------------------------------------- */

  for (const token of interpretedTokens) {
    if (containsTerm(title, token)) {
      score += 20;
    }

    if (containsTerm(category, token)) {
      score += 18;
    }

    if (containsTerm(topics, token)) {
      score += 20;
    }

    if (containsTerm(subjects, token)) {
      score += 18;
    }

    if (containsTerm(themes, token)) {
      score += 15;
    }

    if (containsTerm(skills, token)) {
      score += 10;
    }

    if (containsTerm(description, token)) {
      score += 4;
    }

    if (containsTerm(summary, token)) {
      score += 4;
    }
  }

  /* ---------------------------------------------------------------------- */
  /* ORIGINAL QUERY COVERAGE                                                 */
  /* ---------------------------------------------------------------------- */

  if (originalTokens.length) {
    const coverage =
      matchedOriginalTokens /
      originalTokens.length;

    /*
     * A book that matches only one weak
     * word from a multi-word query should
     * not outrank a book matching the
     * complete intent.
     */
    if (coverage >= 0.75) {
      score += 80;
    } else if (coverage >= 0.5) {
      score += 35;
    } else if (coverage < 0.25) {
      score -= 80;
    }
  }

  /* ---------------------------------------------------------------------- */
  /* DOMAIN MATCHING                                                         */
  /* ---------------------------------------------------------------------- */

  const domainText = normalize(
    [
      title,
      category,
      topics,
      subjects,
      themes,
      skills,
      description,
      summary,
    ].join(" ")
  );

  for (const domain of signals.domains || []) {
    const aliases =
      QUERY_ALIASES[domain] || [];

    const domainMatched =
      aliases.some((alias) =>
        containsTerm(domainText, alias)
      );

    if (domainMatched) {
      score += 90;
    }
  }

  /* ---------------------------------------------------------------------- */
  /* SCIENCE FICTION MUST BE DISTINCT FROM SCIENCE                           */
  /* ---------------------------------------------------------------------- */

  const isScienceFictionQuery =
    normalize(
      originalQuery
    ).includes(
      "science fiction"
    ) ||
    normalize(
      originalQuery
    ).includes(
      "sci fi"
    );

  if (isScienceFictionQuery) {
    const isScienceFictionBook =
      [
        category,
        topics,
        subjects,
        themes,
        description,
        summary,
      ].some((field) =>
        [
          "science fiction",
          "sci fi",
          "speculative fiction",
        ].some((phrase) =>
          containsTerm(field, phrase)
        )
      );

    if (isScienceFictionBook) {
      score += 180;
    } else {
      /*
       * "Science" by itself is NOT enough
       * to satisfy "science fiction".
       */
      score -= 120;
    }
  }

  /* ---------------------------------------------------------------------- */
  /* DIFFICULTY                                                              */
  /* ---------------------------------------------------------------------- */

  const difficulty =
    normalize(
      book?.difficulty ||
        book?.intelligence?.difficulty ||
        ""
    );

  for (const requestedLevel of
    signals.difficulties || []) {
    if (
      difficulty.includes(
        requestedLevel
      )
    ) {
      score += 55;
    }
  }

  /* ---------------------------------------------------------------------- */
  /* MOOD / STYLE                                                            */
  /* ---------------------------------------------------------------------- */

  const literaryText = normalize(
    [
      category,
      topics,
      subjects,
      themes,
      description,
      summary,
    ].join(" ")
  );

  for (const mood of
    signals.moods || []) {
    const aliases =
      MOOD_SIGNALS[mood] || [];

    if (
      aliases.some((alias) =>
        literaryText.includes(
          normalize(alias)
        )
      )
    ) {
      score += 45;
    }
  }

  /* ---------------------------------------------------------------------- */
  /* QUALITY IS SECONDARY                                                    */
  /* ---------------------------------------------------------------------- */

  /*
   * Rating is intentionally tiny compared
   * with relevance.
   */
  score += Math.min(
    Number(book?.rating || 0) * 2,
    10
  );

  return score;
};

/* -------------------------------------------------------------------------- */
/* MINIMUM RELEVANCE THRESHOLD                                                */
/* -------------------------------------------------------------------------- */

const isRelevantEnough = (
  book,
  score,
  originalQuery,
  signals
) => {
  if (score <= 0) {
    return false;
  }

  const queryTokens =
    meaningfulTokens(
      originalQuery
    );

  const fields = getBookFields(book);

  const combined = [
    fields.title,
    fields.category,
    fields.topics,
    fields.subjects,
    fields.themes,
    fields.skills,
    fields.description,
    fields.summary,
  ].join(" ");

  const matchedTokens =
    queryTokens.filter((token) =>
      containsTerm(combined, token)
    );

  const coverage =
    queryTokens.length
      ? matchedTokens.length /
        queryTokens.length
      : 0;

  /*
   * For a multi-word query we require
   * meaningful coverage.
   */
  if (
    queryTokens.length >= 2 &&
    coverage < 0.5
  ) {
    return false;
  }

  /*
   * Explicit domain queries need a domain
   * match, not just a generic word match.
   */
  if (
    signals.domains?.length
  ) {
    const domainMatched =
      signals.domains.some(
        (domain) => {
          const aliases =
            QUERY_ALIASES[
              domain
            ] || [];

          return aliases.some(
            (alias) =>
              containsTerm(combined, alias)
          );
        }
      );

    if (!domainMatched) {
      return false;
    }
  }

  /*
   * Science fiction is a special
   * high-precision query.
   */
  if (
    normalize(originalQuery).includes(
      "science fiction"
    )
  ) {
    const sfMatched = [
      fields.category,
      fields.topics,
      fields.subjects,
      fields.themes,
      fields.description,
      fields.summary,
    ].some((field) =>
      [
        "science fiction",
        "sci fi",
        "speculative fiction",
      ].some((phrase) =>
        field.includes(
          normalize(phrase)
        )
      )
    );

    if (!sfMatched) {
      return false;
    }
  }

  return true;
};

/* -------------------------------------------------------------------------- */
/* CLEAN BOOK                                                                 */
/* -------------------------------------------------------------------------- */

const cleanBook = (book) => {
  const isGutenberg = book.source === "gutenberg";
  // Never infer full digital access from a local catalogue record alone.
  // Local records can still appear as metadata-only search results.
  const readUrl = isGutenberg
    ? `/reader/gutenberg:${book.sourceId}`
    : (book.readUrl || null);
  const previewUrl = book.previewUrl || null;
  const infoUrl = book.infoUrl || null;
  const accessStatus = book.accessStatus || (readUrl ? "full-read" : (previewUrl ? "preview" : "unverified"));
  return {
    ...book,
    _id: String(book._id),
    readUrl,
    previewUrl,
    infoUrl,
    accessStatus,
    availability: book.availability || accessStatus,
    platformReadable: Boolean(readUrl),
    onlineAvailable: Boolean(readUrl),
    isMetadataOnly: !readUrl && !previewUrl,
  };
};

/* -------------------------------------------------------------------------- */
/* UNIQUE BOOKS                                                               */
/* -------------------------------------------------------------------------- */

const uniqueBooks = (books) => {
  const seen = new Set();

  return books.filter((book) => {
    const title = normalize(book?.title);
    const author = normalize(book?.author);
    const canonicalKey = title
      ? `work:${title}:${author}`
      : `${book.source || "local"}:${book.sourceId || book._id}`;
    const sourceKey = `${book.source || "local"}:${book.sourceId || book._id}`;

    if (seen.has(sourceKey) || seen.has(canonicalKey)) return false;
    seen.add(sourceKey);
    if (title) seen.add(canonicalKey);
    return true;
  });
};

/* -------------------------------------------------------------------------- */
/* ACCESS VERIFICATION                                                        */
/* -------------------------------------------------------------------------- */

const verifyOneBook = async (
  book
) => {
  try {
    const result =
      await verifyBookAccess(book);

    if (!result?.readable) {
      return null;
    }

    if (
      ![
        "full-read",
        "external-read",
        "library-available",
      ].includes(
        result.accessStatus
      )
    ) {
      return null;
    }

    return {
      ...book,

      accessStatus:
        result.accessStatus,

      accessSources:
        result.sources || [],
    };
  } catch (error) {
    console.warn(
      `ACCESS VERIFICATION SKIPPED [${book.title}]:`,
      error.message
    );

    return null;
  }
};

const verifyCandidates = async (
  books
) => {
  const verified = [];

  /*
   * Verify more candidates than the old
   * top-8 approach so a weak candidate
   * cannot hide a genuinely relevant one.
   */
  for (
    let index = 0;
    index < books.length;
    index += 5
  ) {
    const batch =
      books.slice(
        index,
        index + 5
      );

    const results =
      await Promise.all(
        batch.map(
          verifyOneBook
        )
      );

    verified.push(
      ...results.filter(Boolean)
    );

    if (
      verified.length >=
      VERIFY_LIMIT
    ) {
      break;
    }
  }

  return verified.slice(
    0,
    VERIFY_LIMIT
  );
};

/* -------------------------------------------------------------------------- */
/* MIDDLEWARE                                                                 */
/* -------------------------------------------------------------------------- */

export const platformSearchMiddleware =
  async (req, res, next) => {
    const query = String(
      req.query?.query || ""
    ).trim();

    if (!query) {
      return next();
    }

    try {
      /*
       * ================================================================
       * 1. UNDERSTAND USER QUERY
       * ================================================================
       *
       * Gemini is used for interpretation only.
       *
       * The ORIGINAL query remains the strongest
       * relevance signal.
       */

      let interpretedQuery =
        query;

      let intent = "";

      try {
        const aiResult =
          await understandLibrarySearch(
            query
          );

        if (
          aiResult?.success &&
          aiResult.searchQuery
        ) {
          interpretedQuery =
            aiResult.searchQuery;

          intent =
            aiResult.intent || "";

          console.log(
            `SMART SEARCH: "${query}" -> "${interpretedQuery}"`
          );
        }
      } catch (error) {
        console.warn(
          "SMART SEARCH AI FALLBACK:",
          error?.message ||
            error
        );
      }

      const signals =
        detectSignals(query);

      /*
       * We also inspect the interpreted
       * query for additional signals.
       */
      const interpretedSignals =
        detectSignals(
          interpretedQuery
        );

      signals.domains =
        unique([
          ...(signals.domains ||
            []),
          ...(interpretedSignals.domains ||
            []),
        ]);

      signals.difficulties =
        unique([
          ...(signals.difficulties ||
            []),
          ...(interpretedSignals.difficulties ||
            []),
        ]);

      signals.moods =
        unique([
          ...(signals.moods || []),
          ...(interpretedSignals.moods ||
            []),
        ]);

      /*
       * ================================================================
       * 2. LOAD LOCAL CATALOGUE
       * ================================================================
       */

      const localBooks =
        await Book.find({})
          .populate(
            "library",
            "name location"
          )
          .select(
            [
              "title",
              "author",
              "isbn",
              "category",
              "description",
              "summary",
              "topics",
              "subjects",
              "themes",
              "skills",
              "prerequisites",
              "learningOutcomes",
              "targetAudience",
              "difficulty",
              "intelligence",
              "language",
              "rating",
              "source",
              "sourceId",
              "yearOfPublication",
              "coverImageUrl",
              "quantity",
              "availability",
              "library",
              "readUrl",
              "infoUrl",
              "accessSources",
              "accessStatus",
            ].join(" ")
          )
          .lean();

      /*
       * ================================================================
       * 3. SCORE LOCAL BOOKS USING ORIGINAL QUERY
       * ================================================================
       */

      const rankedLocal =
        localBooks
          .map((book) => ({
            book,
            score: scoreBook(
              book,
              query,
              interpretedQuery,
              signals
            ),
          }))
          .filter(
            (item) =>
              isRelevantEnough(
                item.book,
                item.score,
                query,
                signals
              )
          )
          .sort(
            (a, b) =>
              b.score -
              a.score
          )
          .slice(
            0,
            LOCAL_CANDIDATE_LIMIT
          )
          .map(
            (item) => item.book
          );

      /*
       * ================================================================
       * 4. VERIFY RELEVANT LOCAL BOOKS
       * ================================================================
       */

      const verifiedLocal =
        await verifyCandidates(
          rankedLocal
        );

      const verifiedLocalKeys = new Set(
        verifiedLocal.map((book) => String(book._id))
      );

      // Preserve relevant catalogue records even when digital access cannot
      // be verified. Search relevance and reading availability are separate.
      const localMetadataOnly = rankedLocal
        .filter((book) => !verifiedLocalKeys.has(String(book._id)))
        .map((book) => ({
          ...book,
          readUrl: null,
          accessStatus: "unverified",
          accessSources: Array.isArray(book.accessSources)
            ? book.accessSources.map((source) => ({
                ...source,
                status: source.status === "verified" ? "unverified" : source.status,
              }))
            : [],
        }));

      /*
       * ================================================================
       * 5. SEARCH GUTENBERG WITH THE REAL USER QUERY
       * ================================================================
       */

      let gutenbergBooks = [];

      try {
        gutenbergBooks =
          await searchGutenberg(
            query,
            {
              limit:
                GUTENBERG_LIMIT,
            }
          );
      } catch (error) {
        console.warn(
          "GUTENBERG SEARCH FALLBACK:",
          error.message
        );

        gutenbergBooks = [];
      }

      /*
       * ================================================================
       * 6. FILTER GUTENBERG RESULTS TOO
       * ================================================================
       */

      const relevantGutenberg =
        gutenbergBooks
          .map((book) => ({
            book,
            score: scoreBook(
              book,
              query,
              interpretedQuery,
              signals
            ),
          }))
          .filter(
            (item) =>
              isRelevantEnough(
                item.book,
                item.score,
                query,
                signals
              )
          )
          .sort(
            (a, b) =>
              b.score -
              a.score
          )
          .map(
            (item) => item.book
          );

      /*
       * ================================================================
       * 7. EXTERNAL METADATA DISCOVERY
       *
       * Return relevant book records even when a full digital copy is
       * not available. External metadata is never treated as proof of
       * free/full-text access.
       * ================================================================
       */

      let externalBooks = [];
      try {
        const metadataQueries = signals.domains.includes("artificialIntelligence")
          ? ["artificial intelligence", "machine learning", "deep learning"]
          : signals.domains.includes("machineLearning")
            ? ["machine learning", "deep learning", "artificial intelligence"]
            : [interpretedQuery || query];
        externalBooks = await searchExternalMetadata(metadataQueries);
      } catch (error) {
        console.warn("EXTERNAL METADATA SEARCH FALLBACK:", error?.message || error);
      }

      const relevantExternal = externalBooks
        .map((book) => ({
          book,
          score: scoreBook(book, query, interpretedQuery, signals),
        }))
        .filter((item) => isRelevantEnough(item.book, item.score, query, signals))
        .sort((a, b) => b.score - a.score)
        .map((item) => item.book);

      /*
       * ================================================================
       * 8. MERGE
       * ================================================================
       */

      const verifiedBooks = uniqueBooks([
        ...verifiedLocal,
        ...localMetadataOnly,
        ...relevantGutenberg,
        ...relevantExternal,
      ]);

      /*
       * ================================================================
       * 8. FINAL RELEVANCE RANKING
       * ================================================================
       */

      const finalResults =
        verifiedBooks
          .map((book) => ({
            book,
            score: scoreBook(
              book,
              query,
              interpretedQuery,
              signals
            ),
          }))
          .filter(
            (item) =>
              isRelevantEnough(
                item.book,
                item.score,
                query,
                signals
              )
          )
          .sort(
            (a, b) =>
              b.score -
              a.score
          )
          .map(
            (item) => item.book
          );

      /*
       * ================================================================
       * 9. SUCCESS
       * ================================================================
       */

      if (finalResults.length) {
        return res.status(200).json({
          success: true,

          query,

          interpretedQuery,

          intent,

          availabilityStatus:
            "available",

          count:
            finalResults.length,

          books:
            finalResults
              .slice(0, 20)
              .map(cleanBook),

          /*
           * IMPORTANT:
           *
           * Search results are NOT personalized
           * recommendation results.
           */
          recommendations: [],

          providers: {
            local:
              verifiedLocal.length >
              0,

            gutenberg:
              relevantGutenberg.length > 0,
            googleBooks: relevantExternal.some((book) => book.source === "google-books"),
            openLibrary: relevantExternal.some((book) => book.source === "open-library"),
          },
        });
      }

      /*
       * ================================================================
       * 10. NO MATCH
       * ================================================================
       *
       * DO NOT:
       *
       * - search Gutenberg with ""
       * - fetch popular books
       * - return random classics
       * - return random high-rated books
       *
       * Search must remain search.
       */

      console.log(
        `SMART SEARCH: no relevant catalogue match for "${query}"`
      );

      return res.status(200).json({
        success: true,

        query,

        interpretedQuery,

        intent,

        availabilityStatus:
          "unavailable",

        searchedTitle: query,

        count: 0,

        books: [],

        recommendations: [],

        providers: {
          local:
            verifiedLocal.length >
            0,

          gutenberg:
            relevantGutenberg.length >
            0,
        },
      });
    } catch (error) {
      /*
       * ================================================================
       * REAL SERVER / DATABASE FAILURE
       * ================================================================
       */

      console.error(
        "PLATFORM SEARCH ERROR:",
        error
      );

      return res.status(503).json({
        success: false,

        availabilityStatus:
          "unknown",

        message:
          "LIBRIS search is temporarily unavailable. Please try again.",

        books: [],

        recommendations: [],
      });
    }
  };