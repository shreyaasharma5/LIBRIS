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

const unique = (values) =>
  [...new Set(values.filter(Boolean))];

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
) =>
  normalizedText.includes(
    normalize(phrase)
  );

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

    if (title.includes(token)) {
      score += 45;
      matched = true;
    }

    if (author.includes(token)) {
      score += 20;
      matched = true;
    }

    if (category.includes(token)) {
      score += 32;
      matched = true;
    }

    if (topics.includes(token)) {
      score += 35;
      matched = true;
    }

    if (subjects.includes(token)) {
      score += 32;
      matched = true;
    }

    if (themes.includes(token)) {
      score += 28;
      matched = true;
    }

    if (skills.includes(token)) {
      score += 18;
      matched = true;
    }

    if (description.includes(token)) {
      score += 8;
      matched = true;
    }

    if (summary.includes(token)) {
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
    if (title.includes(token)) {
      score += 20;
    }

    if (category.includes(token)) {
      score += 18;
    }

    if (topics.includes(token)) {
      score += 20;
    }

    if (subjects.includes(token)) {
      score += 18;
    }

    if (themes.includes(token)) {
      score += 15;
    }

    if (skills.includes(token)) {
      score += 10;
    }

    if (description.includes(token)) {
      score += 4;
    }

    if (summary.includes(token)) {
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
        domainText.includes(
          normalize(alias)
        )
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
          field.includes(
            normalize(phrase)
          )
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
      combined.includes(token)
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
              combined.includes(
                normalize(alias)
              )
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

const cleanBook = (book) => ({
  ...book,

  _id: String(book._id),

  platformReadable: true,
  onlineAvailable: true,

  availability:
    book.accessStatus ||
    book.availability ||
    "online",

  readUrl:
    book.source === "gutenberg"
      ? `/reader/gutenberg:${book.sourceId}`
      : `/reader/${String(
          book._id
        )}`,
});

/* -------------------------------------------------------------------------- */
/* UNIQUE BOOKS                                                               */
/* -------------------------------------------------------------------------- */

const uniqueBooks = (books) => {
  const seen = new Set();

  return books.filter((book) => {
    const key = `${book.source || "local"}:${
      book.sourceId ||
      book._id
    }`;

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);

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
       * 7. MERGE
       * ================================================================
       */

      const verifiedBooks =
        uniqueBooks([
          ...verifiedLocal,
          ...relevantGutenberg,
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
              relevantGutenberg.length >
              0,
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