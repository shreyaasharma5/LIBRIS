import "dotenv/config";
import mongoose from "mongoose";
import Book from "../models/book.js";
import Library from "../models/library.js";
import User from "../models/user.js";

/*
=========================================================
LIBRIS — GUTENBERG RESOURCE NETWORK INGESTION
=========================================================

Purpose:
Safely expand the LIBRIS catalogue using legitimate
Project Gutenberg public-domain metadata and reading URLs.

Design goals:
- Resumable
- Retry-safe
- Timeout-safe
- Duplicate-safe
- Small controlled batches
- Doesn't pretend failed pages created books
- Preserves legitimate Gutenberg access
- Adds useful topic/category metadata
- Can be run repeatedly without duplicating records

IMPORTANT:
LIBRIS stores metadata + legitimate access information.
It does NOT download and host copyrighted material.
=========================================================
*/

const GUTENDEX_BASE = "https://gutendex.com/books";

/*
---------------------------------------------------------
RUN CONFIGURATION
---------------------------------------------------------
*/

const TARGET_NEW_BOOKS = 250;

/*
Do not attempt 1,000 records in one execution.

Run the script repeatedly.

Example:

Run 1 → up to 250
Run 2 → up to 250
Run 3 → up to 250
Run 4 → up to 250

This is much safer than one huge operation.
*/

const MAX_PAGES_PER_RUN = 12;

/*
Gutendex normally returns approximately 32 records/page.
We deliberately process a limited number of pages per run.
*/

const REQUEST_TIMEOUT_MS = 30000;

const MAX_RETRIES = 5;

const REQUEST_DELAY_MS = 600;

const RETRY_BASE_DELAY_MS = 1500;

/*
---------------------------------------------------------
SOURCE
---------------------------------------------------------
*/

const GUTENBERG_PROVIDER = "gutenberg";

/*
---------------------------------------------------------
HELPERS
---------------------------------------------------------
*/

const sleep = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

const clean = (value) =>
  String(value || "")
    .replace(/\s+/g, " ")
    .trim();

/*
---------------------------------------------------------
ROBUST HTTP REQUEST
---------------------------------------------------------
*/

const fetchJson = async (url) => {
  let lastError = null;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    const controller = new AbortController();

    const timeout = setTimeout(
      () => controller.abort(),
      REQUEST_TIMEOUT_MS
    );

    try {
      console.log(
        `   Request attempt ${attempt}/${MAX_RETRIES}`
      );

      const response = await fetch(url, {
        headers: {
          Accept: "application/json",
          "User-Agent":
            "LIBRIS-Digital-Library/1.0",
        },

        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (!response.ok) {
        throw new Error(
          `HTTP ${response.status} ${response.statusText}`
        );
      }

      return await response.json();
    } catch (error) {
      clearTimeout(timeout);

      lastError = error;

      const message =
        error?.name === "AbortError"
          ? "Request timed out"
          : error?.message || "Unknown request error";

      console.warn(
        `   Attempt ${attempt} failed: ${message}`
      );

      if (attempt < MAX_RETRIES) {
        const delay =
          RETRY_BASE_DELAY_MS * attempt;

        console.log(
          `   Retrying in ${delay / 1000}s...`
        );

        await sleep(delay);
      }
    }
  }

  throw lastError;
};

/*
---------------------------------------------------------
AUTHOR
---------------------------------------------------------
*/

const getAuthor = (book) => {
  return (
    clean(book.authors?.[0]?.name) ||
    "Unknown Author"
  );
};

/*
---------------------------------------------------------
YEAR
---------------------------------------------------------

Gutendex does not provide a dependable publication-year
field, so we do NOT invent a precise publication year.

A conservative approximation is only used when author
life dates are available.
---------------------------------------------------------
*/

const getYear = (book) => {
  const author = book.authors?.[0];

  const birthYear = author?.birth_year;
  const deathYear = author?.death_year;

  if (
    Number.isInteger(birthYear) &&
    birthYear > 0 &&
    birthYear < 1900
  ) {
    return birthYear + 30;
  }

  if (
    Number.isInteger(deathYear) &&
    deathYear > 0 &&
    deathYear < 1950
  ) {
    return deathYear - 50;
  }

  return 0;
};

/*
---------------------------------------------------------
TEXT NORMALIZATION
---------------------------------------------------------
*/

const normalizeValues = (values = []) => {
  return [
    ...new Set(
      values
        .map(clean)
        .filter(Boolean)
        .map((value) =>
          value
            .replace(/\s*\(.*?\)\s*/g, "")
            .replace(/\s+/g, " ")
            .trim()
        )
    ),
  ];
};

/*
---------------------------------------------------------
CATEGORY CLASSIFICATION
---------------------------------------------------------

This is intentionally rule-based.

We do not want Gemini inventing catalogue metadata
during ingestion.

Later, we can add a separate Resource Intelligence
enrichment pipeline.
---------------------------------------------------------
*/

const CATEGORY_RULES = [
  {
    category: "Science",
    keywords: [
      "science",
      "physics",
      "chemistry",
      "biology",
      "natural history",
      "astronomy",
      "geology",
      "botany",
      "zoology",
      "medicine",
      "medical",
      "anatomy",
    ],
  },

  {
    category: "Mathematics",
    keywords: [
      "mathematics",
      "mathematical",
      "algebra",
      "geometry",
      "calculus",
      "arithmetic",
      "probability",
      "statistics",
    ],
  },

  {
    category: "Computer Science",
    keywords: [
      "computer",
      "programming",
      "algorithm",
      "software",
      "informatics",
      "computing",
      "machine learning",
      "artificial intelligence",
    ],
  },

  {
    category: "Education",
    keywords: [
      "education",
      "teaching",
      "school",
      "pedagogy",
      "instruction",
      "learning",
      "teacher",
    ],
  },

  {
    category: "History",
    keywords: [
      "history",
      "historical",
      "civilization",
      "war",
      "empire",
      "ancient",
      "medieval",
      "revolution",
    ],
  },

  {
    category: "Philosophy",
    keywords: [
      "philosophy",
      "philosophical",
      "ethics",
      "metaphysics",
      "logic",
      "epistemology",
      "mind",
    ],
  },

  {
    category: "Psychology",
    keywords: [
      "psychology",
      "psychological",
      "psychiatry",
      "mental",
      "behavior",
      "behaviour",
      "mind",
    ],
  },

  {
    category: "Biography",
    keywords: [
      "biography",
      "autobiography",
      "memoir",
      "life of",
    ],
  },

  {
    category: "Travel",
    keywords: [
      "travel",
      "travels",
      "journey",
      "voyage",
      "tour",
      "guide",
    ],
  },

  {
    category: "Poetry",
    keywords: [
      "poetry",
      "poems",
      "poem",
      "verse",
      "sonnets",
    ],
  },

  {
    category: "Drama",
    keywords: [
      "drama",
      "play",
      "plays",
      "theatre",
      "theater",
      "tragedy",
      "comedy",
    ],
  },

  {
    category: "Religion",
    keywords: [
      "religion",
      "religious",
      "bible",
      "christian",
      "islam",
      "hindu",
      "buddhist",
      "theology",
    ],
  },

  {
    category: "Children",
    keywords: [
      "children",
      "child",
      "juvenile",
      "fairy tales",
      "nursery",
    ],
  },

  {
    category: "Romance",
    keywords: [
      "romance",
      "love story",
      "love stories",
    ],
  },

  {
    category: "Mystery",
    keywords: [
      "mystery",
      "detective",
      "crime",
      "criminal",
    ],
  },

  {
    category: "Horror",
    keywords: [
      "horror",
      "ghost",
      "vampire",
      "supernatural",
      "haunted",
    ],
  },

  {
    category: "Science Fiction",
    keywords: [
      "science fiction",
      "sci-fi",
      "space",
      "mars",
      "future",
      "planet",
    ],
  },

  {
    category: "Adventure",
    keywords: [
      "adventure",
      "pirate",
      "exploration",
      "expedition",
    ],
  },

  {
    category: "Fiction",
    keywords: [
      "fiction",
      "novel",
      "novels",
      "stories",
      "story",
    ],
  },
];

const getSearchText = (book) => {
  return [
    book.title,
    ...(book.subjects || []),
    ...(book.bookshelves || []),
  ]
    .map(clean)
    .join(" ")
    .toLowerCase();
};

const getCategory = (book) => {
  const text = getSearchText(book);

  for (const rule of CATEGORY_RULES) {
    const matched = rule.keywords.some((keyword) =>
      text.includes(keyword.toLowerCase())
    );

    if (matched) {
      return rule.category;
    }
  }

  return "Classic";
};

/*
---------------------------------------------------------
THEMES
---------------------------------------------------------
*/

const getThemes = (book) => {
  const values = normalizeValues([
    ...(book.bookshelves || []),
    ...(book.subjects || []),
  ]);

  return values.slice(0, 10);
};

/*
---------------------------------------------------------
DESCRIPTION
---------------------------------------------------------
*/

const getDescription = (
  book,
  category,
  themes
) => {
  const title = clean(book.title);
  const author = getAuthor(book);

  if (themes.length > 0) {
    return `${title} by ${author}, a ${category.toLowerCase()} work associated with ${themes
      .slice(0, 4)
      .join(", ")}. Available through Project Gutenberg as a public-domain resource.`;
  }

  return `${title} by ${author}, available through Project Gutenberg as a public-domain reading resource.`;
};

/*
---------------------------------------------------------
SUMMARY
---------------------------------------------------------
*/

const getSummary = (
  book,
  category,
  themes
) => {
  const title = clean(book.title);

  if (themes.length > 0) {
    return `${title} is a ${category.toLowerCase()} resource associated with ${themes
      .slice(0, 4)
      .join(", ")}.`;
  }

  return `A ${category.toLowerCase()} resource available through Project Gutenberg.`;
};

/*
---------------------------------------------------------
TEXT URL
---------------------------------------------------------
*/

const getTextUrl = (book) => {
  const formats = book.formats || {};

  const textFormat = Object.entries(
    formats
  ).find(([url, mime]) => {
    return (
      String(mime || "")
        .toLowerCase()
        .startsWith("text/plain") &&
      !url.toLowerCase().includes(".zip")
    );
  });

  if (textFormat?.[0]) {
    return textFormat[0];
  }

  return `https://www.gutenberg.org/cache/epub/${book.id}/pg${book.id}.txt`;
};

/*
---------------------------------------------------------
COVER
---------------------------------------------------------
*/

const getCoverUrl = (book) => {
  return `https://www.gutenberg.org/cache/epub/${book.id}/pg${book.id}.cover.medium.jpg`;
};

/*
---------------------------------------------------------
LANGUAGE
---------------------------------------------------------
*/

const getLanguage = (book) => {
  const languages = Array.isArray(book.languages)
    ? book.languages
    : [];

  if (
    languages.length === 1 &&
    languages[0]
  ) {
    return languages[0];
  }

  return "English";
};

/*
---------------------------------------------------------
RESOURCE DATA
---------------------------------------------------------
*/

const buildBookData = (
  remoteBook,
  libraryId,
  librarianId
) => {
  const sourceId = String(remoteBook.id);

  const title = clean(remoteBook.title);

  const author = getAuthor(remoteBook);

  const category = getCategory(
    remoteBook
  );

  const themes = getThemes(
    remoteBook
  );

  const readUrl = getTextUrl(
    remoteBook
  );

  const infoUrl =
    `https://www.gutenberg.org/ebooks/${sourceId}`;

  return {
    title,

    author,

    isbn:
      `LIBRIS-GUTENBERG-${sourceId}`,

    category,

    yearOfPublication:
      getYear(remoteBook),

    rating: 0,

    isMustRead: false,

    description:
      getDescription(
        remoteBook,
        category,
        themes
      ),

    summary:
      getSummary(
        remoteBook,
        category,
        themes
      ),

    themes,

    language:
      getLanguage(remoteBook),

    popularityScore:
      Math.min(
        100,
        Number(
          remoteBook.download_count || 0
        ) / 100
      ),

    coverImageUrl:
      getCoverUrl(remoteBook),

    readUrl,

    infoUrl,

    source:
      GUTENBERG_PROVIDER,

    sourceId,

    library:
      libraryId,

    addedBy:
      librarianId,

    /*
    Gutenberg books are legitimate public-domain
    resources, but this does not mean they are physical
    library inventory.

    Keep quantity at zero.
    Access is handled separately.
    */

    quantity: 0,

    availability:
      "outOfStock",

    accessSources: [
      {
        provider:
          GUTENBERG_PROVIDER,

        sourceId,

        accessType:
          "full-read",

        status:
          "verified",

        readUrl,

        downloadUrl:
          readUrl,

        infoUrl,

        format:
          "text/plain",

        license:
          "Public Domain",

        verifiedAt:
          new Date(),
      },
    ],

    accessStatus:
      "full-read",
  };
};

/*
---------------------------------------------------------
DUPLICATE CHECK
---------------------------------------------------------
*/

const findExistingBook = async (
  sourceId,
  isbn
) => {
  return Book.findOne({
    $or: [
      {
        source:
          GUTENBERG_PROVIDER,

        sourceId,
      },

      {
        isbn,
      },
    ],
  }).lean();
};

/*
---------------------------------------------------------
RUN
---------------------------------------------------------
*/

const run = async () => {
  let connected = false;

  try {
    if (!process.env.MONGO_URI) {
      throw new Error(
        "MONGO_URI is missing from Backend/.env"
      );
    }

    await mongoose.connect(
      process.env.MONGO_URI
    );

    connected = true;

    console.log("");
    console.log(
      "=================================================="
    );
    console.log(
      " LIBRIS GUTENBERG RESOURCE NETWORK"
    );
    console.log(
      "=================================================="
    );

    /*
    -----------------------------------------------------
    LIBRARY
    -----------------------------------------------------
    */

    const library =
      await Library.findOne().sort({
        createdAt: 1,
      });

    if (!library) {
      throw new Error(
        "No library exists. Create a library from the Admin Dashboard first."
      );
    }

    /*
    -----------------------------------------------------
    LIBRARIAN
    -----------------------------------------------------
    */

    const librarian =
      (await User.findOne({
        role: "librarian",

        assignedLibrary:
          library._id,
      })) ||
      (await User.findOne({
        role: "admin",
      }));

    if (!librarian) {
      throw new Error(
        "No librarian/admin user exists to assign as addedBy."
      );
    }

    /*
    -----------------------------------------------------
    CURRENT COUNTS
    -----------------------------------------------------
    */

    const beforeCount =
      await Book.countDocuments();

    const existingGutenbergCount =
      await Book.countDocuments({
        source:
          GUTENBERG_PROVIDER,
      });

    console.log(
      `Existing LIBRIS resources: ${beforeCount}`
    );

    console.log(
      `Existing Gutenberg resources: ${existingGutenbergCount}`
    );

    console.log(
      `Target new resources this run: ${TARGET_NEW_BOOKS}`
    );

    console.log(
      `Maximum API pages this run: ${MAX_PAGES_PER_RUN}`
    );

    console.log("");

    /*
    -----------------------------------------------------
    COUNTERS
    -----------------------------------------------------
    */

    let created = 0;

    let skipped = 0;

    let failed = 0;

    let processed = 0;

    let pagesSucceeded = 0;

    let pagesFailed = 0;

    /*
    -----------------------------------------------------
    START URL
    -----------------------------------------------------

    We deliberately start from page 1 every run.

    Existing resources are skipped using sourceId.

    This makes the importer safely resumable without
    needing a fragile local cursor.
    -----------------------------------------------------
    */

    let nextUrl =
      `${GUTENDEX_BASE}?copyright=false&languages=en&mime_type=text/plain&sort=popular`;

    /*
    -----------------------------------------------------
    PER-RUN LOOP
    -----------------------------------------------------
    */

    for (
      let page = 1;

      page <= MAX_PAGES_PER_RUN &&
      nextUrl &&
      created < TARGET_NEW_BOOKS;

      page++
    ) {
      console.log(
        `Fetching Gutenberg page ${page}/${MAX_PAGES_PER_RUN}...`
      );

      let payload;

      try {
        payload =
          await fetchJson(nextUrl);

        pagesSucceeded++;
      } catch (error) {
        pagesFailed++;

        console.error(
          `Page ${page} failed after ${MAX_RETRIES} attempts.`
        );

        console.error(
          error?.message ||
            "Unknown Gutenberg API error."
        );

        /*
        Do NOT pretend 32 books failed.

        Just stop this run safely.

        Because already-created resources are stored in
        MongoDB, the next execution can continue safely.
        */

        break;
      }

      const results =
        Array.isArray(payload?.results)
          ? payload.results
          : [];

      console.log(
        `   Received ${results.length} resources.`
      );

      /*
      -----------------------------------------------------
      PROCESS RESULTS
      -----------------------------------------------------
      */

      for (
        const remoteBook of results
      ) {
        if (
          created >= TARGET_NEW_BOOKS
        ) {
          break;
        }

        processed++;

        const sourceId =
          String(
            remoteBook?.id || ""
          );

        if (!sourceId) {
          skipped++;

          continue;
        }

        const title =
          clean(
            remoteBook?.title
          );

        if (!title) {
          skipped++;

          continue;
        }

        const isbn =
          `LIBRIS-GUTENBERG-${sourceId}`;

        /*
        -----------------------------------------------
        DUPLICATE CHECK
        -----------------------------------------------
        */

        const existing =
          await findExistingBook(
            sourceId,
            isbn
          );

        if (existing) {
          skipped++;

          continue;
        }

        /*
        -----------------------------------------------
        BUILD DATA
        -----------------------------------------------
        */

        const bookData =
          buildBookData(
            remoteBook,
            library._id,
            librarian._id
          );

        /*
        -----------------------------------------------
        CREATE
        -----------------------------------------------
        */

        try {
          await Book.create(
            bookData
          );

          created++;

          console.log(
            `   + ${created}. ${title} [${bookData.category}]`
          );
        } catch (error) {
          failed++;

          /*
          Duplicate-key race conditions should not
          kill the entire ingestion.
          */

          console.warn(
            `   Could not create "${title}": ${error.message}`
          );
        }
      }

      /*
      -----------------------------------------------------
      NEXT PAGE
      -----------------------------------------------------
      */

      if (
        created >=
        TARGET_NEW_BOOKS
      ) {
        break;
      }

      nextUrl =
        payload?.next || null;

      if (!nextUrl) {
        console.log(
          "   Gutenberg has no more pages."
        );

        break;
      }

      await sleep(
        REQUEST_DELAY_MS
      );
    }

    /*
    -------------------------------------------------------
    FINAL COUNTS
    -------------------------------------------------------
    */

    const afterCount =
      await Book.countDocuments();

    const finalGutenbergCount =
      await Book.countDocuments({
        source:
          GUTENBERG_PROVIDER,
      });

    /*
    -------------------------------------------------------
    CATEGORY BREAKDOWN
    -------------------------------------------------------
    */

    const categoryBreakdown =
      await Book.aggregate([
        {
          $match: {
            source:
              GUTENBERG_PROVIDER,
          },
        },

        {
          $group: {
            _id:
              "$category",

            count: {
              $sum: 1,
            },
          },
        },

        {
          $sort: {
            count: -1,
          },
        },
      ]);

    /*
    -------------------------------------------------------
    RESULT
    -------------------------------------------------------
    */

    console.log("");

    console.log(
      "=================================================="
    );

    console.log(
      " GUTENBERG INGESTION COMPLETE"
    );

    console.log(
      "=================================================="
    );

    console.log(
      `Processed:              ${processed}`
    );

    console.log(
      `Created this run:       ${created}`
    );

    console.log(
      `Skipped existing/invalid: ${skipped}`
    );

    console.log(
      `Failed records:         ${failed}`
    );

    console.log(
      `Successful API pages:   ${pagesSucceeded}`
    );

    console.log(
      `Failed API pages:       ${pagesFailed}`
    );

    console.log(
      `LIBRIS resources before: ${beforeCount}`
    );

    console.log(
      `LIBRIS resources after:  ${afterCount}`
    );

    console.log(
      `Total Gutenberg resources: ${finalGutenbergCount}`
    );

    console.log("");

    console.log(
      "Category distribution:"
    );

    if (
      categoryBreakdown.length === 0
    ) {
      console.log(
        "   No Gutenberg resources found."
      );
    } else {
      for (
        const item of categoryBreakdown
      ) {
        console.log(
          `   ${item._id || "Uncategorized"}: ${item.count}`
        );
      }
    }

    console.log("");

    console.log(
      "Access:"
    );

    console.log(
      "   Gutenberg resources use verified public-domain full-read URLs."
    );

    console.log(
      "   No physical inventory is claimed for imported Gutenberg resources."
    );

    console.log("");

    console.log(
      "Run this command again to continue expanding safely:"
    );

    console.log(
      "   npm run catalog:expand"
    );

    console.log(
      "=================================================="
    );

    console.log("");

  } catch (error) {
    console.error("");

    console.error(
      "=================================================="
    );

    console.error(
      " GUTENBERG INGESTION FAILED"
    );

    console.error(
      "=================================================="
    );

    console.error(
      error?.message ||
        error
    );

    console.error(
      "=================================================="
    );

    console.error("");
    
    process.exitCode = 1;
  } finally {
    if (connected) {
      await mongoose
        .disconnect()
        .catch(() => {});
    }
  }
};

run();