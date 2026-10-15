/*
|--------------------------------------------------------------------------
| LIBRIS RECOMMENDATION SERVICE
|--------------------------------------------------------------------------
|
| Core rule:
|
| RELEVANCE
|    ↓
| PERSONAL FIT
|    ↓
| ACCESS / QUALITY
|
| Popularity NEVER creates relevance.
|
| ReadingProgress is a first-class behavioural signal.
|
| IMPORTANT:
| A ReadingProgress record may refer to an external Gutenberg resource
| which does not exist as a MongoDB Book document.
|
| Therefore:
|
| ReadingProgress
|     ↓
| title / author / category / bookKey
|     ↓
| behavioural inference
|
| must work EVEN WHEN catalogue matching fails.
|--------------------------------------------------------------------------
*/

const GEMINI_API_URL =
  "https://generativelanguage.googleapis.com/v1beta/models";

const DEFAULT_MODEL =
  "gemini-3.5-flash-lite";

const REQUEST_TIMEOUT_MS = 10000;
const CONTEXT_TIMEOUT_MS = 5000;

/* -------------------------------------------------------------------------- */
/* BASIC HELPERS                                                              */
/* -------------------------------------------------------------------------- */

const safeString = (value) => {
  if (
    typeof value === "string"
  ) {
    return value.trim();
  }

  if (
    value === null ||
    value === undefined
  ) {
    return "";
  }

  return String(value).trim();
};

const normalize = (value) =>
  safeString(value)
    .toLowerCase()
    .normalize("NFKD")
    .replace(
      /[\u0300-\u036f]/g,
      ""
    )
    .replace(
      /[^a-z0-9\s]/g,
      " "
    )
    .replace(
      /\s+/g,
      " "
    )
    .trim();

const tokens = (value) =>
  normalize(value)
    .split(/\s+/)
    .filter(
      (token) =>
        token.length > 2
    );

const safeArray = (value) =>
  Array.isArray(value)
    ? value
    : [];

const topValues = (
  map,
  limit = 10
) =>
  [...map.values()]
    .sort(
      (a, b) =>
        b.score - a.score
    )
    .slice(0, limit)
    .map(
      (item) =>
        item.value
    );

const overlap = (
  left,
  right
) => {
  const a = new Set(
    safeArray(left)
      .map(normalize)
      .filter(Boolean)
  );

  const b = new Set(
    safeArray(right)
      .map(normalize)
      .filter(Boolean)
  );

  if (
    !a.size ||
    !b.size
  ) {
    return 0;
  }

  let matches = 0;

  for (const value of a) {
    if (b.has(value)) {
      matches += 1;
    }
  }

  return (
    matches /
    Math.max(
      a.size,
      b.size
    )
  );
};

/* -------------------------------------------------------------------------- */
/* DOMAIN DEFINITIONS                                                         */
/* -------------------------------------------------------------------------- */

const PROFILE_DOMAINS = [
  {
    name:
      "artificial intelligence",

    aliases: [
      "artificial intelligence",
      "machine learning",
      "deep learning",
      "neural network",
      "neural networks",
      "natural language processing",
      "computer vision",
      "generative ai",
      "reinforcement learning",
      "supervised learning",
      "ai",
      "ml",
    ],

    keywords: [
      "artificial intelligence",
      "machine learning",
      "deep learning",
      "neural network",
      "neural networks",
      "natural language processing",
      "computer vision",
      "generative ai",
      "reinforcement learning",
      "supervised learning",
      "unsupervised learning",
      "classification",
      "prediction",
    ],
  },

  {
    name:
      "data science",

    aliases: [
      "data science",
      "data analysis",
      "data analytics",
      "data mining",
      "statistics",
    ],

    keywords: [
      "data science",
      "data analysis",
      "data analytics",
      "data mining",
      "statistics",
      "statistical",
      "regression",
      "dataset",
      "data visualization",
      "probability",
    ],
  },

  {
    name:
      "computer science",

    aliases: [
      "computer science",
      "programming",
      "software engineering",
      "algorithms",
      "data structures",
      "computing",
      "python",
      "javascript",
      "coding",
    ],

    keywords: [
      "computer science",
      "programming",
      "software engineering",
      "algorithms",
      "data structures",
      "computing",
      "python",
      "javascript",
      "coding",
      "computer programming",
    ],
  },

  {
    name:
      "psychology",

    aliases: [
      "psychology",
      "psychological",
      "cognitive psychology",
      "human behavior",
      "human behaviour",
      "behavior",
      "behaviour",
      "mental processes",
    ],

    keywords: [
      "psychology",
      "psychological",
      "cognitive psychology",
      "cognitive",
      "human behavior",
      "human behaviour",
      "behavior",
      "behaviour",
      "personality",
      "mental processes",
      "developmental psychology",
    ],
  },

  {
    name:
      "philosophy",

    aliases: [
      "philosophy",
      "philosophical",
      "ethics",
      "existentialism",
      "stoicism",
      "stoic",
      "morality",
    ],

    keywords: [
      "philosophy",
      "philosophical",
      "ethics",
      "existentialism",
      "stoicism",
      "wisdom",
      "morality",
      "metaphysics",
      "epistemology",
      "logic",
    ],
  },

  {
    name:
      "personal development",

    aliases: [
      "personal development",
      "self improvement",
      "self-improvement",
      "self help",
      "self-help",
      "personal growth",
      "mindfulness",
      "productivity",
      "life purpose",
      "motivation",
    ],

    keywords: [
      "personal development",
      "self improvement",
      "self help",
      "personal growth",
      "mindfulness",
      "productivity",
      "life purpose",
      "wellbeing",
      "well being",
      "resilience",
      "habits",
      "motivation",
    ],
  },

  {
    name:
      "business",

    aliases: [
      "business",
      "management",
      "marketing",
      "entrepreneurship",
      "finance",
      "economics",
    ],

    keywords: [
      "business",
      "management",
      "marketing",
      "entrepreneurship",
      "finance",
      "economics",
      "accounting",
      "leadership",
      "strategy",
    ],
  },

  {
    name:
      "science",

    aliases: [
      "science",
      "biology",
      "chemistry",
      "physics",
      "astronomy",
      "anatomy",
    ],

    keywords: [
      "science",
      "biology",
      "chemistry",
      "physics",
      "astronomy",
      "anatomy",
      "scientific",
      "scientific method",
    ],
  },

  {
    name:
      "literature",

    aliases: [
      "literature",
      "fiction",
      "novel",
      "poetry",
      "classic literature",
    ],

    keywords: [
      "literature",
      "fiction",
      "novel",
      "poetry",
      "classic literature",
      "american literature",
      "english literature",
      "gothic",
      "romance",
    ],
  },
];

/*
 * Related domains.
 *
 * These are deliberately narrow.
 */
const DOMAIN_FAMILIES = {
  "artificial intelligence": [
    "artificial intelligence",
    "data science",
    "computer science",
  ],

  "data science": [
    "data science",
    "artificial intelligence",
    "computer science",
  ],

  "computer science": [
    "computer science",
    "artificial intelligence",
    "data science",
  ],

  psychology: [
    "psychology",
    "personal development",
  ],

  philosophy: [
    "philosophy",
  ],

  "personal development": [
    "personal development",
    "psychology",
  ],

  business: [
    "business",
  ],

  science: [
    "science",
  ],

  literature: [
    "literature",
  ],
};

/* -------------------------------------------------------------------------- */
/* DOMAIN DETECTION                                                           */
/* -------------------------------------------------------------------------- */

const findDomain = (
  value
) => {
  const text = normalize(value);

  if (!text) {
    return null;
  }

  const words = new Set(
    text.split(/\s+/).filter(Boolean)
  );

  for (const domain of PROFILE_DOMAINS) {
    for (const alias of domain.aliases) {
      const normalizedAlias = normalize(alias);

      if (!normalizedAlias) {
        continue;
      }

      if (
        normalizedAlias === "ai" ||
        normalizedAlias === "ml"
      ) {
        if (words.has(normalizedAlias)) {
          return domain;
        }
        continue;
      }

      if (
        text === normalizedAlias ||
        text.includes(normalizedAlias)
      ) {
        return domain;
      }
    }
  }

  return null;
};

const domainsForText = (
  value
) => {
  const text = normalize(value);

  if (!text) {
    return [];
  }

  const words = new Set(
    text.split(/\s+/).filter(Boolean)
  );

  return PROFILE_DOMAINS.filter(
    (domain) =>
      domain.keywords.some(
        (keyword) => {
          const normalizedKeyword =
            normalize(keyword);

          if (!normalizedKeyword) {
            return false;
          }

          if (
            !normalizedKeyword.includes(" ")
          ) {
            return words.has(
              normalizedKeyword
            );
          }

          return text.includes(
            normalizedKeyword
          );
        }
      )
  );
};

const domainsForBook = (
  book
) => {
  const fieldGroups = [
    {
      weight: 5,
      values: [
        book?.title,
        book?.category,
        ...safeArray(book?.topics),
        ...safeArray(book?.themes),
        ...safeArray(book?.skills),
      ],
    },
    {
      weight: 3,
      values: [
        ...safeArray(book?.subjects),
        ...safeArray(book?.bookshelves),
      ],
    },
    {
      weight: 1,
      values: [
        book?.author,
        book?.description,
        book?.summary,
      ],
    },
  ];

  const scores = new Map();

  for (const group of fieldGroups) {
    const text = normalize(
      group.values
        .filter(Boolean)
        .join(" ")
    );

    if (!text) {
      continue;
    }

    for (const domain of domainsForText(text)) {
      scores.set(
        domain.name,
        (scores.get(domain.name) || 0) +
          group.weight
      );
    }
  }

  return PROFILE_DOMAINS.filter(
    (domain) =>
      (scores.get(domain.name) || 0) >= 3
  );
};

/* BOOK TEXT                                                                  */
/* -------------------------------------------------------------------------- */

const bookText = (
  book
) =>
  normalize(
    [
      book?.title,
      book?.author,
      book?.category,
      book?.resourceType,
      book?.description,
      book?.summary,
      ...safeArray(
        book?.topics
      ),
      ...safeArray(
        book?.themes
      ),
      ...safeArray(
        book?.skills
      ),
      ...safeArray(
        book?.learningOutcomes
      ),
      ...safeArray(
        book?.targetAudience
      ),
      ...safeArray(
        book?.subjects
      ),
      ...safeArray(
        book?.bookshelves
      ),
    ].join(" ")
  );

const bookMatchesDomain = (
  book,
  domain
) => {
  if (!domain) {
    return false;
  }

  const text =
    bookText(book);

  return domain.keywords.some(
    (keyword) =>
      text.includes(
        normalize(
          keyword
        )
      )
  );
};

/* -------------------------------------------------------------------------- */
/* QUALITY SIGNALS                                                            */
/* -------------------------------------------------------------------------- */

const popularity = (
  book
) => {
  const history =
    safeArray(
      book?.usersHistory
    ).length;

  const popularityScore =
    Number(
      book?.popularityScore ||
        0
    );

  const rating =
    Number(
      book?.rating || 0
    ) * 10;

  return Math.min(
    100,
    popularityScore +
      Math.min(
        history * 5,
        25
      ) +
      rating
  );
};

const recency = (
  book
) => {
  const created =
    new Date(
      book?.createdAt || 0
    ).getTime();

  if (!created) {
    return 0;
  }

  const days =
    Math.max(
      0,
      (Date.now() -
        created) /
        86400000
    );

  return Math.max(
    0,
    20 -
      days / 18
  );
};

/* -------------------------------------------------------------------------- */
/* READING BEHAVIOUR                                                          */
/* -------------------------------------------------------------------------- */

const progressStrength = (
  progress
) => {
  const percentage =
    Math.max(
      0,
      Math.min(
        100,
        Number(
          progress?.progress ||
            0
        )
      )
    );

  if (
    progress?.status ===
      "finished" ||
    percentage >= 100
  ) {
    return 10;
  }

  if (
    progress?.status ===
      "currently-reading" ||
    percentage >= 75
  ) {
    return 8;
  }

  if (percentage >= 50) {
    return 6;
  }

  if (percentage >= 20) {
    return 4;
  }

  if (percentage > 0) {
    return 2;
  }

  return 1;
};

const readingTimeStrength = (
  progress
) => {
  const seconds =
    Math.max(
      0,
      Number(
        progress?.timeSpentSeconds ||
          0
      )
    );

  if (
    seconds >=
    4 * 3600
  ) {
    return 4;
  }

  if (
    seconds >=
    2 * 3600
  ) {
    return 3;
  }

  if (
    seconds >=
    3600
  ) {
    return 2;
  }

  if (
    seconds >=
    15 * 60
  ) {
    return 1;
  }

  return 0;
};

const recencyStrength = (
  progress
) => {
  const timestamp =
    new Date(
      progress?.lastReadAt ||
        progress?.updatedAt ||
        progress?.startedAt ||
        0
    ).getTime();

  if (!timestamp) {
    return 0;
  }

  const ageDays =
    Math.max(
      0,
      (Date.now() -
        timestamp) /
        86400000
    );

  if (ageDays <= 7) {
    return 4;
  }

  if (ageDays <= 30) {
    return 3;
  }

  if (ageDays <= 90) {
    return 2;
  }

  if (ageDays <= 180) {
    return 1;
  }

  return 0;
};

const readingStrength = (
  progress
) =>
  progressStrength(
    progress
  ) +
  readingTimeStrength(
    progress
  ) +
  recencyStrength(
    progress
  );

/* -------------------------------------------------------------------------- */
/* WEIGHTED MAPS                                                              */
/* -------------------------------------------------------------------------- */

const addWeightedValue = (
  map,
  value,
  weight
) => {
  const clean = safeString(value);

  if (!clean || !Number.isFinite(Number(weight)) || Number(weight) <= 0) {
    return;
  }

  // A missing score map should never crash recommendations.
  if (!(map instanceof Map)) {
    return;
  }

  const key = normalize(clean);
  if (!key) return;

  const existing = map.get(key);
  if (existing) {
    existing.score += Number(weight);
    return;
  }

  map.set(key, {
    value: clean,
    score: Number(weight),
  });
};

const addBookSignals = (
  maps,
  book,
  weight
) => {
  if (
    !book ||
    weight <= 0
  ) {
    return;
  }

  addWeightedValue(
    maps.category,
    book?.category,
    weight
  );

  addWeightedValue(
    maps.author,
    book?.author,
    weight
  );

  addWeightedValue(
    maps.difficulty,
    book?.difficulty,
    weight
  );

  for (const topic of
    safeArray(
      book?.topics
    )) {
    addWeightedValue(
      maps.topic,
      topic,
      weight
    );
  }

  for (const theme of
    safeArray(
      book?.themes
    )) {
    addWeightedValue(
      maps.theme,
      theme,
      weight
    );
  }

  for (const skill of
    safeArray(
      book?.skills
    )) {
    addWeightedValue(
      maps.skill,
      skill,
      weight
    );
  }
};

/* -------------------------------------------------------------------------- */
/* DIRECT READING RECORD INFERENCE                                            */
/* -------------------------------------------------------------------------- */

/*
 * This is the critical fix.
 *
 * ReadingProgress may refer to:
 *
 * gutenberg:18477
 *
 * even when no MongoDB Book exists for 18477.
 *
 * We therefore infer behaviour directly from:
 *
 * - title
 * - author
 * - category
 *
 * without needing a catalogue match.
 */

const inferReadingRecordSignals = (
  progress
) => {
  const text =
    [
      progress?.title,
      progress?.author,
      progress?.category,
    ]
      .filter(Boolean)
      .join(" ");

  const detectedDomains =
    domainsForText(text);

  const categories =
    new Set();

  const topics =
    new Set();

  const themes =
    new Set();

  const skills =
    new Set();

  if (
    progress?.category
  ) {
    categories.add(
      safeString(
        progress.category
      )
    );
  }

  for (const domain of
    detectedDomains) {
    categories.add(
      domain.name
    );

    topics.add(
      domain.name
    );

    themes.add(
      domain.name
    );
  }

  /*
   * Psychology-specific signals.
   */
  const normalizedText =
    normalize(text);

  if (
    normalizedText.includes(
      "psychology"
    ) ||
    normalizedText.includes(
      "psychological"
    ) ||
    normalizedText.includes(
      "human nature"
    ) ||
    normalizedText.includes(
      "human behavior"
    ) ||
    normalizedText.includes(
      "human behaviour"
    )
  ) {
    categories.add(
      "Psychology"
    );

    topics.add(
      "Psychology"
    );

    topics.add(
      "Human Behavior"
    );

    themes.add(
      "Human Behavior"
    );
  }

  /*
   * Literature can be learned from the title/category too,
   * but it should not automatically dominate psychology.
   */
  if (
    normalizedText.includes(
      "novel"
    ) ||
    normalizedText.includes(
      "fiction"
    ) ||
    normalizedText.includes(
      "poetry"
    )
  ) {
    categories.add(
      "Literature"
    );
  }

  return {
    domains:
      detectedDomains,

    categories: [
      ...categories,
    ],

    topics: [
      ...topics,
    ],

    themes: [
      ...themes,
    ],

    skills: [
      ...skills,
    ],
  };
};

/* -------------------------------------------------------------------------- */
/* BEHAVIOURAL PROFILE                                                        */
/* -------------------------------------------------------------------------- */

const buildBehavioralProfile = (
  readingProgress = []
) => {
  const maps = {
    category:
      new Map(),

    author:
      new Map(),

    topic:
      new Map(),

    theme:
      new Map(),

    skill:
      new Map(),

    difficulty:
      new Map(),
  };

  const matchedReadingBooks =
    [];

  const directReadingSignals =
    [];

  const progressByBook =
    new Map();

  const finishedBookIds =
    new Set();

  const currentlyReadingBookIds =
    new Set();

  for (const progress of
    safeArray(
      readingProgress
    )) {
    const bookKey =
      safeString(
        progress?.bookKey
      );

    if (!bookKey) {
      continue;
    }

    const strength =
      readingStrength(
        progress
      );

    if (
      strength <= 0
    ) {
      continue;
    }

    progressByBook.set(
      bookKey,
      {
        progress,
        strength,
      }
    );

    if (
      progress?.status ===
        "finished" ||
      Number(
        progress?.progress ||
          0
      ) >= 100
    ) {
      finishedBookIds.add(
        bookKey
      );
    }

    if (
      progress?.status ===
      "currently-reading"
    ) {
      currentlyReadingBookIds.add(
        bookKey
      );
    }

    /*
     * DIRECT inference from ReadingProgress.
     */
    const inferred =
      inferReadingRecordSignals(
        progress
      );

    directReadingSignals.push(
      {
        progress,
        strength,
        ...inferred,
      }
    );

    /*
     * Add the direct record's category/author.
     */
    addWeightedValue(
      maps.category,
      progress?.category,
      strength * 1.2
    );

    addWeightedValue(
      maps.author,
      progress?.author,
      strength * 1.0
    );

    /*
     * Add inferred domains/topics.
     */
    for (const category of
      inferred.categories) {
      addWeightedValue(
        maps.category,
        category,
        strength * 1.5
      );
    }

    for (const topic of
      inferred.topics) {
      addWeightedValue(
        maps.topic,
        topic,
        strength * 1.5
      );
    }

    for (const theme of
      inferred.themes) {
      addWeightedValue(
        maps.theme,
        theme,
        strength * 1.2
      );
    }

    for (const skill of
      inferred.skills) {
      addWeightedValue(
        maps.skill,
        skill,
        strength * 1.2
      );
    }
  }

  return {
    categoryScores:
      maps.category,

    authorScores:
      maps.author,

    topicScores:
      maps.topic,

    themeScores:
      maps.theme,

    skillScores:
      maps.skill,

    difficultyScores:
      maps.difficulty,

    progressByBook,

    finishedBookIds,

    currentlyReadingBookIds,

    hasReadingHistory:
      progressByBook.size >
      0,

    topCategories:
      topValues(
        maps.category
      ),

    topAuthors:
      topValues(
        maps.author
      ),

    topTopics:
      topValues(
        maps.topic
      ),

    topThemes:
      topValues(
        maps.theme
      ),

    topSkills:
      topValues(
        maps.skill
      ),

    topDifficulties:
      topValues(
        maps.difficulty
      ),

    matchedReadingBooks,

    directReadingSignals,
  };
};

/* -------------------------------------------------------------------------- */
/* CATALOGUE MATCHING                                                         */
/* -------------------------------------------------------------------------- */

const normalizeIdentifier =
  (value) =>
    safeString(value)
      .toLowerCase()
      .replace(
        /^\/+/,
        ""
      )
      .replace(
        /\/+$/,
        ""
      );

const identifierVariants = (
  value
) => {
  const raw =
    normalizeIdentifier(
      value
    );

  if (!raw) {
    return [];
  }

  const variants =
    new Set([
      raw,
    ]);

  if (
    raw.includes(
      "gutenberg:"
    )
  ) {
    variants.add(
      raw.replace(
        "gutenberg:",
        ""
      )
    );
  }

  if (
    raw.includes(
      "openstax:"
    )
  ) {
    variants.add(
      raw.replace(
        "openstax:",
        ""
      )
    );
  }

  if (
    raw.includes(
      "openlibrary:"
    )
  ) {
    variants.add(
      raw.replace(
        "openlibrary:",
        ""
      )
    );
  }

  if (
    raw.includes(
      "/reader/"
    )
  ) {
    variants.add(
      raw.split(
        "/reader/"
      ).pop()
    );
  }

  return [
    ...variants,
  ].filter(Boolean);
};

const catalogueIdentifiers = (
  book
) => {
  const values = [
    book?._id,
    book?.id,
    book?.bookKey,
    book?.isbn,
    book?.sourceId,
    book?.providerBookId,
    book?.externalId,
  ];

  for (const source of
    safeArray(
      book?.accessSources
    )) {
    values.push(
      source?.sourceId,
      source?.providerBookId,
      source?.readUrl,
      source?.infoUrl
    );
  }

  const identifiers =
    new Set();

  for (const value of
    values) {
    for (const variant of
      identifierVariants(
        value
      )) {
      identifiers.add(
        variant
      );
    }
  }

  return identifiers;
};

const progressIdentifiers = (
  progress
) => {
  const values = [
    progress?.bookKey,
    progress?.bookId,
    progress?.isbn,
  ];

  const identifiers =
    new Set();

  for (const value of
    values) {
    for (const variant of
      identifierVariants(
        value
      )) {
      identifiers.add(
        variant
      );
    }
  }

  return identifiers;
};

const findCatalogueBook =
  (
    progress,
    catalogBooks
  ) => {
    const books =
      safeArray(
        catalogBooks
      );

    const progressIds =
      progressIdentifiers(
        progress
      );

    /*
     * Stable identifiers.
     */
    for (const book of
      books) {
      const ids =
        catalogueIdentifiers(
          book
        );

      for (const id of
        progressIds) {
        if (
          ids.has(id)
        ) {
          return book;
        }
      }
    }

    /*
     * Exact title + author.
     */
    const title =
      normalize(
        progress?.title
      );

    const author =
      normalize(
        progress?.author
      );

    if (title) {
      const exact =
        books.find(
          (book) =>
            normalize(
              book?.title
            ) === title &&
            author &&
            normalize(
              book?.author
            ) === author
        );

      if (exact) {
        return exact;
      }

      /*
       * Exact title fallback.
       */
      const titleMatch =
        books.find(
          (book) =>
            normalize(
              book?.title
            ) === title
        );

      if (titleMatch) {
        return titleMatch;
      }
    }

    return null;
  };

/* -------------------------------------------------------------------------- */
/* ENRICH BEHAVIOURAL PROFILE                                                 */
/* -------------------------------------------------------------------------- */

const enrichBehavioralProfile =
  (
    behavioral,
    readingProgress = [],
    catalogBooks = []
  ) => {
    if (!behavioral || typeof behavioral !== "object") {
      return behavioral;
    }

    // buildBehavioralProfile returns score maps using *Scores names.
    // addBookSignals expects category/author/topic/theme/skill/difficulty.
    const signalMaps = {
      category: behavioral.categoryScores,
      author: behavioral.authorScores,
      topic: behavioral.topicScores,
      theme: behavioral.themeScores,
      skill: behavioral.skillScores,
      difficulty: behavioral.difficultyScores,
    };

    for (const progress of
      safeArray(
        readingProgress
      )) {
      const strength =
        readingStrength(
          progress
        );

      if (
        strength <= 0
      ) {
        continue;
      }

      const catalogueBook =
        findCatalogueBook(
          progress,
          catalogBooks
        );

      if (
        catalogueBook
      ) {
        /*
         * Catalogue metadata gives richer signals.
         */
        addBookSignals(
          signalMaps,
          catalogueBook,
          strength
        );

        behavioral.matchedReadingBooks.push(
          {
            book:
              catalogueBook,

            progress,

            strength,
          }
        );

        console.log(
          `RECOMMENDATION READING MATCH: ${
            catalogueBook?.title ||
            "Untitled"
          }`
        );
      } else {
        /*
         * IMPORTANT:
         *
         * Do NOT discard the reading record.
         *
         * The record may be an external Gutenberg resource.
         */
        console.log(
          `RECOMMENDATION READING MATCH FAILED: key=${safeString(
            progress?.bookKey
          )} title=${
            safeString(
              progress?.title
            ) ||
            "unknown"
          }`
        );

        const inferred =
          inferReadingRecordSignals(
            progress
          );

        /*
         * Direct behavioural signal
         * has already been added in buildBehavioralProfile.
         *
         * Add a second controlled boost for actual reading.
         */
        for (const category of
          inferred.categories) {
          addWeightedValue(
            behavioral.categoryScores,
            category,
            strength * 2
          );
        }

        for (const topic of
          inferred.topics) {
          addWeightedValue(
            behavioral.topicScores,
            topic,
            strength * 2
          );
        }

        for (const theme of
          inferred.themes) {
          addWeightedValue(
            behavioral.themeScores,
            theme,
            strength * 1.5
          );
        }
      }
    }

    behavioral.topCategories =
      topValues(
        behavioral.categoryScores
      );

    behavioral.topAuthors =
      topValues(
        behavioral.authorScores
      );

    behavioral.topTopics =
      topValues(
        behavioral.topicScores
      );

    behavioral.topThemes =
      topValues(
        behavioral.themeScores
      );

    behavioral.topSkills =
      topValues(
        behavioral.skillScores
      );

    behavioral.topDifficulties =
      topValues(
        behavioral.difficultyScores
      );

    return behavioral;
  };

/* -------------------------------------------------------------------------- */
/* DOMAIN RANKING                                                             */
/* -------------------------------------------------------------------------- */

const rankRecommendationDomains =
  ({
    interests = [],
    preferredTopics = [],
    preferredGenres = [],
    learningGoals = [],
    behavioral = {},
  }) => {
    const scores =
      new Map();

    const add = (
      name,
      weight
    ) => {
      if (
        !name ||
        weight <= 0
      ) {
        return;
      }

      scores.set(
        name,
        (scores.get(
          name
        ) || 0) +
          weight
      );
    };

    /*
     * Explicit profile signals.
     *
     * Moderate weight.
     */
    for (const value of
      interests) {
      const domain =
        findDomain(value);

      if (domain) {
        add(
          domain.name,
          12
        );
      }
    }

    for (const value of
      preferredTopics) {
      const domain =
        findDomain(value);

      if (domain) {
        add(
          domain.name,
          8
        );
      }
    }

    for (const value of
      preferredGenres) {
      const domain =
        findDomain(value);

      if (domain) {
        add(
          domain.name,
          6
        );
      }
    }

    for (const value of
      learningGoals) {
      const domain =
        findDomain(value);

      if (domain) {
        add(
          domain.name,
          4
        );
      }
    }

    /*
     * ACTUAL READING HISTORY.
     *
     * This is deliberately stronger.
     */
    for (const item of
      safeArray(
        behavioral?.directReadingSignals
      )) {
      const strength =
        Number(
          item?.strength ||
            0
        );

      for (const domain of
        safeArray(
          item?.domains
        )) {
        add(
          domain?.name,
          strength * 5
        );
      }
    }

    /*
     * Catalogue-matched reading books.
     */
    for (const item of
      safeArray(
        behavioral?.matchedReadingBooks
      )) {
      const strength =
        Number(
          item?.strength ||
            0
        );

      for (const domain of
        domainsForBook(
          item?.book
        )) {
        add(
          domain.name,
          strength * 5
        );
      }
    }

    return [
      ...scores.entries(),
    ]
      .sort(
        (a, b) =>
          b[1] -
          a[1]
      )
      .map(
        ([
          name,
          score,
        ]) => ({
          name,
          score,
        })
      );
  };

/* -------------------------------------------------------------------------- */
/* USER PROFILE                                                               */
/* -------------------------------------------------------------------------- */

export const buildUserProfile =
  (
    user = {},
    readingProgress = [],
    catalogBooks = []
  ) => {
    const categoryCounts =
      new Map();

    const authorCounts =
      new Map();

    const themeCounts =
      new Map();

    const topicCounts =
      new Map();

    const skillCounts =
      new Map();

    const difficultyCounts =
      new Map();

    const maps = {
      category:
        categoryCounts,

      author:
        authorCounts,

      theme:
        themeCounts,

      topic:
        topicCounts,

      skill:
        skillCounts,

      difficulty:
        difficultyCounts,
    };

    /*
     * Explicit profile.
     */
    const interests =
      safeArray(
        user?.interests
      );

    const preferredTopics =
      safeArray(
        user?.preferredTopics
      );

    const preferredGenres =
      safeArray(
        user?.preferredGenres
      );

    const learningGoals =
      safeArray(
        user?.learningGoals
      );

    for (const value of [
      ...interests,
      ...preferredTopics,
      ...preferredGenres,
    ]) {
      addWeightedValue(
        categoryCounts,
        value,
        5
      );

      addWeightedValue(
        topicCounts,
        value,
        5
      );

      addWeightedValue(
        themeCounts,
        value,
        4
      );
    }

    for (const goal of
      learningGoals) {
      addWeightedValue(
        themeCounts,
        goal,
        3
      );

      addWeightedValue(
        skillCounts,
        goal,
        3
      );
    }

    /*
     * Existing explicit interactions.
     */
    const interactions = [
      ...safeArray(
        user?.wishlist
      ).map(
        (book) => ({
          book,
          weight: 3,
        })
      ),

      ...safeArray(
        user?.currentlyBorrowedBooks
      ).map(
        (item) => ({
          book:
            item?.book,
          weight: 5,
        })
      ),

      ...safeArray(
        user?.previouslyBorrowedBooks
      ).map(
        (item) => ({
          book:
            item?.book,
          weight: 6,
        })
      ),
    ].filter(
      (item) =>
        item?.book
    );

    for (const item of
      interactions) {
      addBookSignals(
        maps,
        item.book,
        item.weight
      );
    }

    /*
     * Reading history.
     */
    let behavioral =
      buildBehavioralProfile(
        readingProgress
      );

    behavioral =
      enrichBehavioralProfile(
        behavioral,
        readingProgress,
        catalogBooks
      );

    /*
     * Merge explicit + behavioural metadata.
     */
    const preferredCategories =
      [
        ...new Set([
          ...topValues(
            categoryCounts,
            12
          ),

          ...safeArray(
            behavioral.topCategories
          ),
        ]),
      ].slice(
        0,
        16
      );

    const preferredAuthors =
      [
        ...new Set([
          ...topValues(
            authorCounts,
            10
          ),

          ...safeArray(
            behavioral.topAuthors
          ),
        ]),
      ].slice(
        0,
        14
      );

    const mergedPreferredTopics =
      [
        ...new Set([
          ...topValues(
            topicCounts,
            12
          ),

          ...safeArray(
            behavioral.topTopics
          ),
        ]),
      ].slice(
        0,
        18
      );

    const preferredThemes =
      [
        ...new Set([
          ...topValues(
            themeCounts,
            12
          ),

          ...safeArray(
            behavioral.topThemes
          ),
        ]),
      ].slice(
        0,
        18
      );

    const preferredSkills =
      [
        ...new Set([
          ...topValues(
            skillCounts,
            12
          ),

          ...safeArray(
            behavioral.topSkills
          ),
        ]),
      ].slice(
        0,
        16
      );

    const rankedDomains =
      rankRecommendationDomains({
        interests,

        preferredTopics: mergedPreferredTopics,

        preferredGenres,

        learningGoals,

        behavioral,
      });

    /*
     * Only strongest 2 primary domains.
     *
     * Their family can add closely related domains.
     */
    const primaryDomains =
      rankedDomains.slice(
        0,
        2
      );

    const recommendationDomainNames =
      new Set();

    for (const domain of
      primaryDomains) {
      for (const familyDomain of
        DOMAIN_FAMILIES[
          domain.name
        ] || [
          domain.name,
        ]) {
        recommendationDomainNames.add(
          familyDomain
        );
      }
    }

    /*
     * If there is actual reading history, add the strongest
     * behavioural domain family even if it wasn't in top 2.
     */
    const strongestBehavioural =
      safeArray(
        behavioral.directReadingSignals
      )
        .flatMap(
          (item) =>
            safeArray(
              item?.domains
            ).map(
              (domain) => ({
                name:
                  domain.name,

                strength:
                  Number(
                    item?.strength ||
                      0
                  ),
              })
            )
        )
        .reduce(
          (map, item) => {
            map.set(
              item.name,
              (map.get(
                item.name
              ) || 0) +
                item.strength
            );

            return map;
          },
          new Map()
        );

    const strongestBehaviouralDomain =
      [
        ...strongestBehavioural.entries(),
      ].sort(
        (a, b) =>
          b[1] -
          a[1]
      )[0];

    if (
      strongestBehaviouralDomain
    ) {
      const family =
        DOMAIN_FAMILIES[
          strongestBehaviouralDomain[0]
        ] || [
          strongestBehaviouralDomain[0],
        ];

      for (const name of
        family) {
        recommendationDomainNames.add(
          name
        );
      }
    }

    const recommendationDomains =
      [
        ...recommendationDomainNames,
      ].map(
        (name) => ({
          name,

          score:
            rankedDomains.find(
              (item) =>
                item.name ===
                name
            )?.score ||
            strongestBehavioural.get(
              name
            ) ||
            0,
        })
      );

    console.log(
      `RECOMMENDATION READING SIGNALS: ${
        behavioral.topCategories.join(
          ", "
        ) ||
        behavioral.topTopics.join(
          ", "
        ) ||
        "none"
      }`
    );

    console.log(
      `RECOMMENDATION PRIMARY DOMAINS: ${
        primaryDomains
          .map(
            (item) =>
              `${item.name} (${item.score.toFixed(
                1
              )})`
          )
          .join(", ") ||
        "none"
      }`
    );

    console.log(
      `RECOMMENDATION ACTIVE DOMAINS: ${
        recommendationDomains
          .map(
            (item) =>
              item.name
          )
          .join(", ") ||
        "none"
      }`
    );

    return {
      preferredCategories,

      preferredAuthors,

      preferredTopics,

      preferredThemes,

      preferredSkills,

      preferredGenres,

      interests,

      learningGoals,

      preferredDifficulties:
        topValues(
          difficultyCounts,
          5
        ),

      skillLevel:
        user?.skillLevel ||
        "not-specified",

      readingPreferences:
        user?.readingPreferences ||
        {},

      hasHistory:
        behavioral.hasReadingHistory ||
        interactions.length >
          0,

      hasReadingHistory:
        behavioral.hasReadingHistory,

      hasOnboarding:
        Boolean(
          user?.onboardingCompleted ||
          interests.length ||
          preferredGenres.length ||
          learningGoals.length
        ),

      behavioral,

      learnedCategories:
        behavioral.topCategories,

      learnedTopics:
        behavioral.topTopics,

      learnedAuthors:
        behavioral.topAuthors,

      learnedThemes:
        behavioral.topThemes,

      learnedSkills:
        behavioral.topSkills,

      recommendationDomains,

      primaryRecommendationDomains:
        primaryDomains,
    };
  };

/* -------------------------------------------------------------------------- */
/* PROFILE RELEVANCE FILTER                                                   */
/* -------------------------------------------------------------------------- */

export const getProfileRelevantBooks =
  (
    books = [],
    profile = {}
  ) => {
    const catalogue =
      safeArray(books);

    /*
     * When actual reading behavior exists, the strongest
     * behavioral domains are the hard relevance gate.
     *
     * Related/active domains are useful for ranking, but they
     * must not independently admit weakly related books.
     */
    const primaryDomains =
      safeArray(
        profile?.primaryRecommendationDomains
      )
        .map(
          (domain) =>
            typeof domain ===
            "string"
              ? domain
              : domain?.name
        )
        .filter(Boolean);

    const activeDomains =
      safeArray(
        profile?.recommendationDomains
      )
        .map(
          (domain) =>
            typeof domain ===
            "string"
              ? domain
              : domain?.name
        )
        .filter(Boolean);

    const domains =
      primaryDomains.length
        ? primaryDomains
        : activeDomains;

    const learnedTopics =
      safeArray(
        profile?.learnedTopics
      );

    const learnedSkills =
      safeArray(
        profile?.learnedSkills
      );

    /*
     * If we know the user's domain, enforce it.
     */
    if (
      domains.length
    ) {
      const relevant =
        catalogue.filter(
          (book) => {
            /*
             * Domain match.
             */
            if (
              domains.some(
                (domainName) => {
                  const domain =
                    PROFILE_DOMAINS.find(
                      (item) =>
                        item.name ===
                        domainName
                    );

                  return (
                    domain &&
                    bookMatchesDomain(
                      book,
                      domain
                    )
                  );
                }
              )
            ) {
              return true;
            }

            /*
             * Learned topic match.
             */
            if (
              learnedTopics.some(
                (topic) =>
                  bookMatchesValue(
                    book,
                    topic
                  )
              )
            ) {
              return true;
            }

            /*
             * Learned skill match.
             */
            if (
              learnedSkills.some(
                (skill) =>
                  bookMatchesValue(
                    book,
                    skill
                  )
              )
            ) {
              return true;
            }

            return false;
          }
        );

      console.log(
        `RECOMMENDATION PERSONALIZED POOL: ${relevant.length}/${catalogue.length}`
      );

      return relevant;
    }

    /*
     * Cold start fallback.
     */
    const signals = [
      ...safeArray(
        profile?.interests
      ),

      ...safeArray(
        profile?.preferredTopics
      ),

      ...safeArray(
        profile?.preferredGenres
      ),

      ...safeArray(
        profile?.preferredCategories
      ),
    ].filter(Boolean);

    if (!signals.length) {
      console.log(
        `RECOMMENDATION PERSONALIZED POOL: ${catalogue.length}/${catalogue.length}`
      );

      return catalogue;
    }

    const filtered =
      catalogue.filter(
        (book) =>
          signals.some(
            (signal) =>
              bookMatchesValue(
                book,
                signal
              )
          )
      );

    console.log(
      `RECOMMENDATION PERSONALIZED POOL: ${filtered.length}/${catalogue.length}`
    );

    return filtered;
  };

/* -------------------------------------------------------------------------- */
/* GENERIC BOOK VALUE MATCH                                                   */
/* -------------------------------------------------------------------------- */

const bookMatchesValue = (
  book,
  value
) => {
  const normalizedValue =
    normalize(value);

  if (
    !normalizedValue
  ) {
    return false;
  }

  const domain =
    findDomain(value);

  if (domain) {
    return bookMatchesDomain(
      book,
      domain
    );
  }

  const fields = [
    book?.category,

    ...safeArray(
      book?.topics
    ),

    ...safeArray(
      book?.themes
    ),

    ...safeArray(
      book?.skills
    ),

    ...safeArray(
      book?.learningOutcomes
    ),
  ]
    .map(normalize)
    .filter(Boolean);

  return fields.some(
    (field) =>
      field ===
        normalizedValue ||
      field.includes(
        normalizedValue
      ) ||
      normalizedValue.includes(
        field
      )
  );
};

/* -------------------------------------------------------------------------- */
/* BOOK SCORING                                                               */
/* -------------------------------------------------------------------------- */

export const scoreBookForProfile =
  (
    book,
    profile = {},
    contextBook = null
  ) => {
    let score = 0;

    const behavioral =
      profile?.behavioral ||
      {};

    /*
     * Quality is secondary.
     */
    score +=
      Number(
        book?.rating || 0
      ) * 2;

    /*
     * Popularity is deliberately tiny.
     */
    score +=
      popularity(book) *
      0.025;

    score +=
      recency(book) *
      0.08;

    /*
     * Domain fit.
     */
    const activeDomains =
      safeArray(
        profile?.recommendationDomains
      ).map(
        (domain) =>
          typeof domain ===
          "string"
            ? domain
            : domain?.name
      );

    const candidateDomains =
      domainsForBook(
        book
      ).map(
        (domain) =>
          domain.name
      );

    for (const domain of
      activeDomains) {
      if (
        candidateDomains.includes(
          domain
        )
      ) {
        score += 40;
      }
    }

    /*
     * Explicit categories.
     */
    if (
      safeArray(
        profile?.preferredCategories
      ).some(
        (category) =>
          normalize(
            category
          ) ===
          normalize(
            book?.category
          )
      )
    ) {
      score += 18;
    }

    /*
     * Explicit author.
     */
    if (
      safeArray(
        profile?.preferredAuthors
      ).some(
        (author) =>
          normalize(
            author
          ) ===
          normalize(
            book?.author
          )
      )
    ) {
      score += 16;
    }

    /*
     * Topics.
     */
    score +=
      overlap(
        book?.topics,
        profile?.preferredTopics
      ) * 30;

    /*
     * Themes.
     */
    score +=
      overlap(
        book?.themes,
        profile?.preferredThemes
      ) * 26;

    /*
     * Skills.
     */
    score +=
      overlap(
        book?.skills,
        profile?.preferredSkills
      ) * 32;

    /*
     * Behavioural category.
     */
    const categoryScore =
      behavioral
        ?.categoryScores
        ?.get(
          normalize(
            book?.category
          )
        )?.score ||
      0;

    score += Math.min(
      categoryScore * 3.2,
      55
    );

    /*
     * Behavioural author.
     */
    const authorScore =
      behavioral
        ?.authorScores
        ?.get(
          normalize(
            book?.author
          )
        )?.score ||
      0;

    score += Math.min(
      authorScore * 2.2,
      35
    );

    /*
     * Behavioural topics.
     */
    const topicScore =
      safeArray(
        book?.topics
      ).reduce(
        (
          total,
          topic
        ) =>
          total +
          (
            behavioral
              ?.topicScores
              ?.get(
                normalize(
                  topic
                )
              )?.score ||
            0
          ),
        0
      );

    score += Math.min(
      topicScore * 3.5,
      75
    );

    /*
     * Behavioural themes.
     */
    const themeScore =
      safeArray(
        book?.themes
      ).reduce(
        (
          total,
          theme
        ) =>
          total +
          (
            behavioral
              ?.themeScores
              ?.get(
                normalize(
                  theme
                )
              )?.score ||
            0
          ),
        0
      );

    score += Math.min(
      themeScore * 2.5,
      50
    );

    /*
     * Behavioural skills.
     */
    const skillScore =
      safeArray(
        book?.skills
      ).reduce(
        (
          total,
          skill
        ) =>
          total +
          (
            behavioral
              ?.skillScores
              ?.get(
                normalize(
                  skill
                )
              )?.score ||
            0
          ),
        0
      );

    score += Math.min(
      skillScore * 2.5,
      50
    );

    /*
     * Context matching for unavailable-resource alternatives.
     */
    if (
      contextBook
    ) {
      if (
        normalize(
          book?.author
        ) &&
        normalize(
          book?.author
        ) ===
          normalize(
            contextBook?.author
          )
      ) {
        score += 22;
      }

      if (
        normalize(
          book?.category
        ) &&
        normalize(
          book?.category
        ) ===
          normalize(
            contextBook?.category
          )
      ) {
        score += 20;
      }

      score +=
        overlap(
          book?.topics,
          contextBook?.topics
        ) * 40;

      score +=
        overlap(
          book?.themes,
          contextBook?.themes
        ) * 35;

      score +=
        overlap(
          tokens(
            bookText(book)
          ),
          tokens(
            bookText(
              contextBook
            )
          )
        ) * 18;
    }

    return score;
  };

/* -------------------------------------------------------------------------- */
/* DIVERSITY                                                                  */
/* -------------------------------------------------------------------------- */

const diversityPenalty = (
  book,
  selected
) => {
  if (
    !selected.length
  ) {
    return 0;
  }

  const sameCategory =
    selected.filter(
      (item) =>
        normalize(
          item?.category
        ) ===
        normalize(
          book?.category
        )
    ).length;

  const sameAuthor =
    selected.filter(
      (item) =>
        normalize(
          item?.author
        ) ===
        normalize(
          book?.author
        )
    ).length;

  return (
    sameCategory * 5 +
    sameAuthor * 12
  );
};

export const diversifyRankedBooks =
  (
    books = [],
    profile = {},
    contextBook = null,
    limit = 6,
    excludedIds = new Set()
  ) => {
    const candidates =
      safeArray(books)
        .filter(Boolean)
        .filter(
          (book) =>
            !excludedIds.has(
              String(
                book?._id
              )
            )
        )
        .map(
          (book) => ({
            book,

            score:
              scoreBookForProfile(
                book,
                profile,
                contextBook
              ),
          })
        );

    const selected = [];

    const remaining =
      [...candidates];

    while (
      remaining.length &&
      selected.length <
        limit
    ) {
      let bestIndex = 0;

      let bestScore =
        -Infinity;

      remaining.forEach(
        (
          candidate,
          index
        ) => {
          const adjusted =
            candidate.score -
            diversityPenalty(
              candidate.book,
              selected
            );

          if (
            adjusted >
            bestScore
          ) {
            bestScore =
              adjusted;

            bestIndex =
              index;
          }
        }
      );

      const [winner] =
        remaining.splice(
          bestIndex,
          1
        );

      selected.push(
        winner.book
      );
    }

    return selected;
  };

/* -------------------------------------------------------------------------- */
/* UNAVAILABLE-RESOURCE RECOMMENDATIONS                                       */
/* -------------------------------------------------------------------------- */

const fetchSearchedBookContext =
  async (
    searchedTitle
  ) => {
    const controller =
      new AbortController();

    const timeout =
      setTimeout(
        () =>
          controller.abort(),
        CONTEXT_TIMEOUT_MS
      );

    try {
      const url =
        new URL(
          "https://openlibrary.org/search.json"
        );

      url.searchParams.set(
        "title",
        searchedTitle
      );

      url.searchParams.set(
        "limit",
        "1"
      );

      url.searchParams.set(
        "fields",
        "title,author_name,subject,first_publish_year,description"
      );

      const response =
        await fetch(
          url,
          {
            headers: {
              Accept:
                "application/json",

              "User-Agent":
                "LIBRIS-Digital-Library/2.0",
            },

            signal:
              controller.signal,
          }
        );

      if (
        !response.ok
      ) {
        return null;
      }

      const data =
        await response.json();

      const item =
        Array.isArray(
          data?.docs
        )
          ? data.docs[0]
          : null;

      if (!item) {
        return null;
      }

      return {
        title:
          item.title ||
          searchedTitle,

        author:
          safeArray(
            item.author_name
          )[0] || "",

        subjects:
          safeArray(
            item.subject
          ).slice(
            0,
            30
          ),

        description:
          typeof item.description ===
          "string"
            ? item.description
            : safeArray(
                item.description
              ).join(" "),
      };
    } catch {
      return null;
    } finally {
      clearTimeout(
        timeout
      );
    }
  };

const contextToBook = (
  context,
  title
) =>
  context
    ? {
        title:
          context.title ||
          title,

        author:
          context.author ||
          "",

        category:
          safeArray(
            context.subjects
          )[0] || "",

        topics:
          safeArray(
            context.subjects
          ),

        themes:
          safeArray(
            context.subjects
          ),

        description:
          context.description ||
          "",

        summary:
          context.description ||
          "",
      }
    : {
        title,
      };

const parseJson = (
  text
) => {
  const clean =
    safeString(text);

  try {
    return JSON.parse(
      clean
    );
  } catch {}

  const start =
    clean.indexOf(
      "{"
    );

  const end =
    clean.lastIndexOf(
      "}"
    );

  if (
    start >= 0 &&
    end > start
  ) {
    return JSON.parse(
      clean.slice(
        start,
        end + 1
      )
    );
  }

  throw new Error(
    "Invalid JSON"
  );
};

export const rankAvailableRecommendations =
  async (
    searchedTitle,
    availableBooks
  ) => {
    if (
      !searchedTitle ||
      !safeArray(
        availableBooks
      ).length
    ) {
      return [];
    }

    const context =
      await fetchSearchedBookContext(
        searchedTitle
      );

    const contextBook =
      contextToBook(
        context,
        searchedTitle
      );

    /*
     * Deterministic relevance gate.
     */
    const contextTokens =
      tokens(
        [
          contextBook?.title,
          contextBook?.author,
          contextBook?.category,
          ...safeArray(
            contextBook?.topics
          ),
        ].join(" ")
      );

    const relevant =
      availableBooks.filter(
        (book) => {
          const text =
            bookText(book);

          return contextTokens.some(
            (token) =>
              text.includes(
                token
              )
          );
        }
      );

    /*
     * Honest no-match.
     */
    if (
      !relevant.length
    ) {
      return [];
    }

    const localRanked =
      diversifyRankedBooks(
        relevant,
        {
          preferredCategories:
            [],

          preferredAuthors:
            [],

          preferredTopics:
            [],

          preferredThemes:
            [],

          preferredSkills:
            [],

          recommendationDomains:
            [],

          behavioral: {
            categoryScores:
              new Map(),

            authorScores:
              new Map(),

            topicScores:
              new Map(),

            themeScores:
              new Map(),

            skillScores:
              new Map(),
          },
        },
        contextBook,
        Math.min(
          6,
          relevant.length
        )
      );

    const localIds =
      localRanked.map(
        (book) =>
          String(
            book?._id
          )
      );

    const apiKey =
      safeString(
        process.env.GEMINI_API_KEY
      );

    if (!apiKey) {
      return localIds;
    }

    const model =
      safeString(
        process.env.GEMINI_MODEL
      ) ||
      DEFAULT_MODEL;

    const candidates =
      relevant.map(
        (book) => ({
          id: String(
            book?._id
          ),

          title:
            book?.title ||
            "",

          author:
            book?.author ||
            "",

          category:
            book?.category ||
            "",

          topics:
            safeArray(
              book?.topics
            ),

          themes:
            safeArray(
              book?.themes
            ),

          skills:
            safeArray(
              book?.skills
            ),

          description:
            book?.description ||
            "",

          summary:
            book?.summary ||
            "",
        })
      );

    const prompt = `
You are LIBRIS's unavailable-resource recommendation layer.

The requested resource is unavailable.

Rank ONLY the supplied candidates.

Prioritize:
- genuine subject similarity
- topic similarity
- theme similarity
- skill similarity
- author similarity
- quality

Never invent a resource.
Never invent an ID.
Never return an ID not supplied.

Requested resource:
${JSON.stringify(
  contextBook
)}

Candidates:
${JSON.stringify(
  candidates
)}

Return only:

{
  "recommendedIds": [
    "id1",
    "id2",
    "id3"
  ]
}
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
            method:
              "POST",

            headers: {
              "Content-Type":
                "application/json",

              "x-goog-api-key":
                apiKey,
            },

            body: JSON.stringify({
              contents: [
                {
                  role:
                    "user",

                  parts: [
                    {
                      text:
                        prompt,
                    },
                  ],
                },
              ],

              generationConfig: {
                responseMimeType:
                  "application/json",

                maxOutputTokens:
                  256,
              },
            }),

            signal:
              controller.signal,
          }
        );

      if (
        !response.ok
      ) {
        return localIds;
      }

      const data =
        await response.json();

      const parsed =
        parseJson(
          data?.candidates?.[0]
            ?.content?.parts?.[0]
            ?.text || ""
        );

      const validIds =
        new Set(
          candidates.map(
            (candidate) =>
              candidate.id
          )
        );

      const ids =
        safeArray(
          parsed?.recommendedIds
        )
          .map(String)
          .filter(
            (id) =>
              validIds.has(id)
          )
          .slice(
            0,
            6
          );

      return ids.length
        ? ids
        : localIds;
    } catch {
      return localIds;
    } finally {
      clearTimeout(
        timeout
      );
    }
  };