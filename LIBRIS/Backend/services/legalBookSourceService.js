const GUTENDEX_API = "https://gutendex.com/books";
const GUTENBERG_TEXT_BASE =
  "https://www.gutenberg.org/cache/epub";

const REQUEST_TIMEOUT_MS = 3500;
const VERIFY_CACHE_TTL = 30 * 60 * 1000;

const verificationCache = new Map();

/*
=========================================================
NORMALIZATION
=========================================================
*/

const normalize = (value) =>
  String(value || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/*
=========================================================
HTTP TIMEOUT
=========================================================
*/

const withTimeout = async (
  url,
  options = {},
  timeoutMs = REQUEST_TIMEOUT_MS
) => {
  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    timeoutMs
  );

  try {
    return await fetch(url, {
      ...options,
      redirect: "follow",
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
};

/*
=========================================================
GUTENBERG TEXT URL
=========================================================
*/

const getFallbackTextUrl = (id) =>
  `${GUTENBERG_TEXT_BASE}/${id}/pg${id}.txt`;

const getTextFormatUrl = (book) => {
  const formats = book?.formats || {};

  const entry = Object.entries(formats).find(
    ([mime, url]) =>
      String(mime)
        .toLowerCase()
        .startsWith("text/plain") &&
      Boolean(url)
  );

  return (
    entry?.[1] ||
    (book?.id
      ? getFallbackTextUrl(book.id)
      : null)
  );
};

/*
=========================================================
BOOK METADATA
=========================================================
*/

const getCoverUrl = (book) =>
  book?.formats?.["image/jpeg"] ||
  book?.formats?.[
    "image/jpeg; charset=utf-8"
  ] ||
  null;

const getAuthor = (book) =>
  Array.isArray(book?.authors) &&
  book.authors[0]
    ? book.authors[0].name
    : "Unknown author";

/*
=========================================================
GUTENDEX → LIBRIS RESOURCE
=========================================================
*/

const toPlatformBook = (book) => ({
  _id: `gutenberg:${book.id}`,

  source: "gutenberg",

  sourceId: String(book.id),

  title: book.title,

  author: getAuthor(book),

  category:
    Array.isArray(book.bookshelves) &&
    book.bookshelves[0]
      ? book.bookshelves[0]
      : Array.isArray(book.subjects) &&
        book.subjects[0]
      ? book.subjects[0]
      : "Classic Literature",

  description:
    Array.isArray(book.summaries)
      ? book.summaries[0] || ""
      : "",

  summary:
    Array.isArray(book.summaries)
      ? book.summaries[0] || ""
      : "",

  coverImageUrl: getCoverUrl(book),

  yearOfPublication: null,

  rating: 0,

  quantity: 1,

  availability: "available",

  platformReadable: true,

  onlineAvailable: true,

  readUrl:
    `/reader/gutenberg:${book.id}`,

  infoUrl:
    `https://www.gutenberg.org/ebooks/${book.id}`,

  library: {
    name:
      "LIBRIS Legal Reading Collection",

    location: "Online",
  },

  /*
   * Preserve Gutenberg's subject metadata.
   * This is critical for LIBRIS relevance scoring.
   */

  subjects:
    Array.isArray(book.subjects)
      ? book.subjects.slice(0, 20)
      : [],

  bookshelves:
    Array.isArray(book.bookshelves)
      ? book.bookshelves.slice(0, 20)
      : [],

  topics:
    Array.isArray(book.subjects)
      ? book.subjects.slice(0, 20)
      : [],

  themes:
    Array.isArray(book.bookshelves)
      ? book.bookshelves.slice(0, 20)
      : [],

  skills: [],

  difficulty: "unknown",

  targetAudience: [],

  license:
    "Project Gutenberg public-domain / permission-based ebook; jurisdiction varies",

  provider: "Project Gutenberg",

  providerBookId:
    String(book.id),
});

/*
=========================================================
GUTENBERG AVAILABILITY
=========================================================
*/

const hasUsPublicDomainStatus = (book) =>
  book?.copyright === false;

const hasReadableTextFormat = (book) =>
  Boolean(getTextFormatUrl(book));

export const verifyGutenbergReadable =
  async (bookOrId) => {
    const book =
      typeof bookOrId === "object"
        ? bookOrId
        : null;

    const id =
      book ? book.id : bookOrId;

    if (!id) return false;

    const textUrl =
      getTextFormatUrl(
        book || { id }
      );

    if (!textUrl) return false;

    const key =
      `${String(id)}:${textUrl}`;

    const cached =
      verificationCache.get(key);

    if (
      cached &&
      Date.now() -
        cached.checkedAt <
        VERIFY_CACHE_TTL
    ) {
      return cached.available;
    }

    let available = false;

    try {
      const response =
        await withTimeout(
          textUrl,
          {
            method: "GET",

            headers: {
              Accept: "text/plain",

              Range:
                "bytes=0-4095",

              "User-Agent":
                "LIBRIS-Digital-Library/1.0 (student reading library)",
            },
          },
          REQUEST_TIMEOUT_MS
        );

      if (response.ok) {
        const sample =
          await response.text();

        const normalized =
          sample.toLowerCase();

        available =
          sample.trim().length >
            1000 &&
          !normalized.includes(
            "404 not found"
          ) &&
          !normalized.includes(
            "access denied"
          ) &&
          !normalized.includes(
            "page not found"
          );
      }
    } catch (error) {
      console.warn(
        `GUTENBERG VERIFY FAILED [${id}]:`,
        error.message
      );
    }

    verificationCache.set(
      key,
      {
        available,
        checkedAt: Date.now(),
      }
    );

    return available;
  };

/*
=========================================================
GUTENDEX REQUEST
=========================================================
*/

const fetchGutendex = async (
  params
) => {
  const url =
    new URL(GUTENDEX_API);

  for (
    const [key, value] of
    Object.entries(params)
  ) {
    if (
      value !== undefined &&
      value !== null &&
      value !== ""
    ) {
      url.searchParams.set(
        key,
        value
      );
    }
  }

  try {
    const response =
      await withTimeout(
        url.toString(),
        {
          headers: {
            Accept:
              "application/json",

            "User-Agent":
              "LIBRIS-Digital-Library/1.0 (student reading library)",
          },
        }
      );

    if (!response.ok) {
      console.warn(
        `GUTENDEX HTTP ${response.status}`
      );

      return [];
    }

    const data =
      await response.json();

    return Array.isArray(
      data?.results
    )
      ? data.results
      : [];
  } catch (error) {
    console.warn(
      "GUTENDEX SOURCE FALLBACK:",
      error.message
    );

    return [];
  }
};

/*
=========================================================
DEDUPLICATION
=========================================================
*/

const dedupe = (books) => {
  const seen = new Set();

  return books.filter(
    (book) => {
      const key =
        String(book.id);

      if (seen.has(key)) {
        return false;
      }

      seen.add(key);

      return true;
    }
  );
};

/*
=========================================================
QUERY TERMS
=========================================================
*/

const STOP_WORDS =
  new Set([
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
  ]);

const getMeaningfulTerms = (
  query
) =>
  normalize(query)
    .split(" ")
    .filter(
      (term) =>
        term.length > 2 &&
        !STOP_WORDS.has(term)
    );

/*
=========================================================
TOPIC QUERIES
=========================================================
*/

const getTopicQueries = (
  query
) => {
  const normalized =
    normalize(query);

  const terms =
    getMeaningfulTerms(query);

  const queries = [];

  /*
   * Preserve important multi-word
   * concepts.
   */

  const compoundTopics = [
    "science fiction",
    "machine learning",
    "artificial intelligence",
    "data science",
    "computer science",
    "human behavior",
    "human behaviour",
    "world history",
    "ancient history",
    "modern history",
  ];

  for (
    const topic of compoundTopics
  ) {
    if (
      normalized.includes(topic)
    ) {
      queries.push(topic);
    }
  }

  /*
   * If no compound topic exists,
   * use the meaningful query phrase.
   */

  if (
    queries.length === 0 &&
    terms.length > 0
  ) {
    queries.push(
      terms.join(" ")
    );
  }

  /*
   * Individual terms provide
   * controlled recall.
   */

  for (
    const term of terms
  ) {
    if (
      !queries.includes(term)
    ) {
      queries.push(term);
    }
  }

  return queries.slice(0, 3);
};

/*
=========================================================
VERIFY CANDIDATES
=========================================================
*/

const verifyCandidates = async (
  candidates,
  limit
) => {
  const readable = [];

  const concurrency = 5;

  for (
    let index = 0;
    index < candidates.length &&
    readable.length < limit;
    index += concurrency
  ) {
    const batch =
      candidates.slice(
        index,
        index + concurrency
      );

    const results =
      await Promise.all(
        batch.map(
          async (candidate) => {
            if (
              !hasUsPublicDomainStatus(
                candidate
              ) ||
              !hasReadableTextFormat(
                candidate
              )
            ) {
              return null;
            }

            const isReadable =
              await verifyGutenbergReadable(
                candidate
              );

            return isReadable
              ? candidate
              : null;
          }
        )
      );

    for (
      const result of results
    ) {
      if (result) {
        readable.push(
          toPlatformBook(
            result
          )
        );
      }

      if (
        readable.length >=
        limit
      ) {
        break;
      }
    }
  }

  return readable.slice(
    0,
    limit
  );
};

/*
=========================================================
GUTENBERG SEARCH
=========================================================

IMPORTANT PERFORMANCE CHANGE:

Previously LIBRIS could perform many
sequential Gutendex requests.

Now:

TITLE SEARCH
       +
TOPIC SEARCHES
       ↓
RUN IN PARALLEL
       ↓
DEDUPE
       ↓
VERIFY
       ↓
RETURN

Gutenberg remains an external enrichment
source, but it cannot dominate search time.
=========================================================
*/

export const searchGutenberg =
  async (
    query,
    {
      limit = 12,
      popular = false,
    } = {}
  ) => {
    const clean =
      String(query || "").trim();

    if (!clean && !popular) {
      return [];
    }

    let raw = [];

    if (clean) {
      /*
       * -------------------------------------------------
       * TITLE/AUTHOR SEARCH
       * -------------------------------------------------
       */

      const titlePromise =
        fetchGutendex({
          search: clean,

          languages: "en",

          copyright: "false",

          mime_type: "text/",

          sort: "popular",
        });

      /*
       * -------------------------------------------------
       * TOPIC SEARCH
       * -------------------------------------------------
       */

      const topicQueries =
        getTopicQueries(clean);

      const topicPromises =
        topicQueries.map(
          (topic) =>
            fetchGutendex({
              topic,

              languages: "en",

              copyright: "false",

              mime_type: "text/",

              sort: "popular",
            })
        );

      /*
       * Everything runs simultaneously.
       */

      const [
        titleResults,
        ...topicResults
      ] = await Promise.all([
        titlePromise,
        ...topicPromises,
      ]);

      raw.push(
        ...(titleResults || [])
      );

      for (
        const results of
        topicResults
      ) {
        raw.push(
          ...(results || [])
        );
      }

      /*
       * If nothing came back, try only
       * one controlled term search.
       *
       * This is a fallback, not the
       * normal path.
       */

      if (!raw.length) {
        const firstTerm =
          getMeaningfulTerms(
            clean
          )[0];

        if (firstTerm) {
          raw =
            await fetchGutendex({
              search: firstTerm,

              languages: "en",

              copyright: "false",

              mime_type: "text/",

              sort: "popular",
            });
        }
      }
    } else {
      /*
       * Dedicated popularity/discovery
       * mode only.
       */

      raw =
        await fetchGutendex({
          languages: "en",

          copyright: "false",

          mime_type: "text/",

          sort: "popular",
        });
    }

    /*
     * ---------------------------------------------------
     * DEDUPE
     * ---------------------------------------------------
     */

    const candidates =
      dedupe(raw).slice(
        0,
        Math.max(
          limit * 3,
          24
        )
      );

    /*
     * ---------------------------------------------------
     * VERIFY
     * ---------------------------------------------------
     */

    return verifyCandidates(
      candidates,
      limit
    );
  };

/*
=========================================================
GET SINGLE GUTENBERG BOOK
=========================================================
*/

export const getGutenbergBook =
  async (id) => {
    const cleanId =
      String(id || "")
        .replace(
          /[^0-9]/g,
          ""
        );

    if (!cleanId) {
      return null;
    }

    const results =
      await fetchGutendex({
        ids: cleanId,

        copyright: "false",

        mime_type: "text/",
      });

    const book =
      results[0];

    if (
      !book ||
      !hasUsPublicDomainStatus(
        book
      ) ||
      !hasReadableTextFormat(
        book
      )
    ) {
      return null;
    }

    if (
      !(await verifyGutenbergReadable(
        book
      ))
    ) {
      return null;
    }

    return toPlatformBook(
      book
    );
  };

/*
=========================================================
GET GUTENBERG TEXT
=========================================================
*/

export const getGutenbergText =
  async (id) => {
    const cleanId =
      String(id || "")
        .replace(
          /[^0-9]/g,
          ""
        );

    if (!cleanId) {
      return null;
    }

    const results =
      await fetchGutendex({
        ids: cleanId,

        copyright: "false",

        mime_type: "text/",
      });

    const book =
      results[0];

    if (
      !book ||
      !hasUsPublicDomainStatus(
        book
      ) ||
      !hasReadableTextFormat(
        book
      )
    ) {
      return null;
    }

    const textUrl =
      getTextFormatUrl(book);

    const response =
      await withTimeout(
        textUrl,
        {
          headers: {
            Accept:
              "text/plain",

            "User-Agent":
              "LIBRIS-Digital-Library/1.0 (student reading library)",
          },
        },
        15000
      );

    if (!response.ok) {
      return null;
    }

    const text =
      await response.text();

    if (!text.trim()) {
      return null;
    }

    return {
      content: text,

      source:
        "Project Gutenberg",

      sourceBookId:
        cleanId,

      sourceUrl:
        `https://www.gutenberg.org/ebooks/${cleanId}`,

      textUrl,

      licenseNotice:
        "This eBook is provided under the Project Gutenberg License. Copyright status can vary by country; users outside the United States should check local law.",
    };
  };