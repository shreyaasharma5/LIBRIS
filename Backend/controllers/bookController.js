import asyncHandler from "express-async-handler";
import Library from "../models/library.js";
import Book from "../models/book.js";
import ReadingProgress from "../models/readingProgress.js";
import mongoose from "mongoose";
import User from "../models/user.js";

import {
  buildUserProfile,
  diversifyRankedBooks,
  scoreBookForProfile,
  getProfileRelevantBooks,
} from "../services/recommendationService.js";

// ============================================================
// EXTERNAL BOOK API HELPERS
// ============================================================

const OPEN_LIBRARY_FIELDS =
  "key,title,author_name,cover_i,first_publish_year,isbn,edition_key,has_fulltext,public_scan_b,ia,subject";

const safeArray = (value) =>
  Array.isArray(value) ? value : [];

// ============================================================
// COVER IMAGE HELPERS
// ============================================================

const getCoverUrl = (book) => {
  const url = String(book?.coverImageUrl || "").trim();

  if (!url) return null;

  if (!/^https?:\/\//i.test(url)) return null;

  return url;
};

// ============================================================
// NORMALIZE LOCAL BOOK
// ============================================================

const normalizeLocalBook = (book) => {
  const object = book?.toObject
    ? book.toObject()
    : { ...book };

  object.coverImageUrl = getCoverUrl(object);
  object.platformReadable =
    object.accessStatus === "full-read" ||
    object.accessStatus === "external-read" ||
    safeArray(object.accessSources).some((source) =>
      source?.status === "verified" &&
      ["full-read", "external-read"].includes(source?.accessType) &&
      Boolean(source?.readUrl)
    );

  return object;
};

// ============================================================
// NORMALIZE OPEN LIBRARY BOOK
// ============================================================

const normalizeOpenLibraryBook = (item) => {
  const workId =
    item.key?.replace("/works/", "") || "";

  const title =
    item.title || "Untitled";

  const author =
    safeArray(item.author_name)[0] ||
    "Unknown author";

  const iaId =
    safeArray(item.ia)[0];

  const isbn =
    safeArray(item.isbn)[0] ||
    safeArray(item.edition_key)[0] ||
    null;

  let coverImageUrl = null;

  if (item.cover_i) {
    coverImageUrl =
      `https://covers.openlibrary.org/b/id/${item.cover_i}-L.jpg`;
  } else if (isbn) {
    const cleanIsbn = String(isbn).replace(
      /[^0-9Xx]/g,
      ""
    );

    if (cleanIsbn) {
      coverImageUrl =
        `https://covers.openlibrary.org/isbn/${cleanIsbn}-L.jpg`;
    }
  }

  return {
    _id: `openlibrary:${
      workId ||
      encodeURIComponent(title)
    }`,

    externalId: workId,

    source: "openlibrary",

    title,

    author,

    isbn,

    category:
      safeArray(item.subject)[0] ||
      "Book",

    yearOfPublication:
      item.first_publish_year ||
      null,

    coverImageUrl,

    readUrl:
      (item.has_fulltext || item.public_scan_b) && iaId
        ? `https://archive.org/details/${encodeURIComponent(iaId)}`
        : null,

    previewUrl: iaId
      ? `https://archive.org/details/${encodeURIComponent(iaId)}`
      : null,

    infoUrl: workId
      ? `https://openlibrary.org/works/${workId}`
      : `https://openlibrary.org/search?q=${encodeURIComponent(
          title
        )}`,

    library: null,

    copiesAvailable: null,

    availability:
      item.has_fulltext || item.public_scan_b
        ? "online"
        : "catalog",

    // Provider metadata signals that text may exist; it is not the same as
    // a verified direct reading URL, so keep the status conservative.
    platformReadable: Boolean(iaId && (item.has_fulltext || item.public_scan_b)),
    accessStatus: iaId && (item.has_fulltext || item.public_scan_b)
      ? "external-read"
      : "metadata-only",
  };
};

// ============================================================
// NORMALIZE GOOGLE BOOK
// ============================================================

const normalizeGoogleBook = (item) => {
  const info =
    item.volumeInfo || {};

  const access =
    item.accessInfo || {};

  const title =
    info.title || "Untitled";

  let coverImageUrl =
    info.imageLinks?.thumbnail ||
    info.imageLinks?.smallThumbnail ||
    null;

  if (coverImageUrl) {
    coverImageUrl =
      coverImageUrl.replace(
        /^http:\/\//i,
        "https://"
      );
  }

  return {
    _id: `google:${item.id}`,

    externalId: item.id,

    source: "google",

    title,

    author:
      safeArray(info.authors)[0] ||
      "Unknown author",

    isbn:
      safeArray(info.industryIdentifiers).find(
        (identifier) =>
          identifier.type === "ISBN_13"
      )?.identifier ||
      safeArray(info.industryIdentifiers).find(
        (identifier) =>
          identifier.type === "ISBN_10"
      )?.identifier ||
      null,

    category:
      safeArray(info.categories)[0] ||
      "Book",

    yearOfPublication:
      info.publishedDate
        ? Number.parseInt(
            info.publishedDate.slice(0, 4),
            10
          ) || null
        : null,

    coverImageUrl,

    // A Google Books info page is not proof that full text is readable.
    readUrl:
      access.viewability === "ALL_PAGES"
        ? access.webReaderLink || info.previewLink || null
        : null,

    previewUrl:
      access.viewability && access.viewability !== "NO_PAGES"
        ? info.previewLink || access.webReaderLink || null
        : null,

    infoUrl:
      info.infoLink ||
      `https://books.google.com/books?id=${encodeURIComponent(item.id)}`,

    library: null,

    copiesAvailable: null,

    availability:
      access.viewability === "ALL_PAGES"
        ? "online"
        : access.viewability && access.viewability !== "NO_PAGES"
          ? "preview"
          : "catalog",

    platformReadable: access.viewability === "ALL_PAGES" && Boolean(access.webReaderLink || info.previewLink),
    accessStatus: access.viewability === "ALL_PAGES"
      ? "full-read"
      : access.viewability && access.viewability !== "NO_PAGES"
        ? "preview-only"
        : "metadata-only",
  };
};

// ============================================================
// COVER VALIDATION
// ONLY USED BY BOOKS SECTION
// ============================================================

const coverValidationCache = new Map();

const COVER_CACHE_TTL =
  5 * 60 * 1000;

const COVER_CHECK_TIMEOUT =
  2500;

const isUsableCoverUrl = async (url) => {
  const cleanUrl =
    String(url || "").trim();

  if (!cleanUrl) {
    return false;
  }

  const cached =
    coverValidationCache.get(
      cleanUrl
    );

  if (
    cached &&
    Date.now() -
      cached.checkedAt <
      COVER_CACHE_TTL
  ) {
    return cached.valid;
  }

  let valid = false;

  try {
    const controller =
      new AbortController();

    const timeout =
      setTimeout(
        () => controller.abort(),
        COVER_CHECK_TIMEOUT
      );

    let response =
      await fetch(
        cleanUrl,
        {
          method: "HEAD",
          redirect: "follow",
          signal:
            controller.signal,
        }
      );

    clearTimeout(timeout);

    let contentType =
      response.headers.get(
        "content-type"
      ) || "";

    valid =
      response.ok &&
      contentType
        .toLowerCase()
        .startsWith("image/");

    if (!valid) {
      const getController =
        new AbortController();

      const getTimeout =
        setTimeout(
          () => getController.abort(),
          COVER_CHECK_TIMEOUT
        );

      response =
        await fetch(
          cleanUrl,
          {
            method: "GET",
            redirect: "follow",
            headers: {
              Range:
                "bytes=0-4096",
            },
            signal:
              getController.signal,
          }
        );

      clearTimeout(getTimeout);

      contentType =
        response.headers.get(
          "content-type"
        ) || "";

      valid =
        response.ok &&
        contentType
          .toLowerCase()
          .startsWith("image/");
    }
  } catch {
    valid = false;
  }

  coverValidationCache.set(
    cleanUrl,
    {
      valid,
      checkedAt: Date.now(),
    }
  );

  return valid;
};

const filterBooksWithWorkingCovers =
  async (books) => {
    const checked =
      await Promise.all(
        books.map(
          async (book) => {
            const normalized =
              normalizeLocalBook(
                book
              );

            if (!normalized.coverImageUrl) {
              // Keep books with missing covers; the UI renders a designed
              // title/author fallback and may try an ISBN-based cover endpoint.
              return normalized;
            }

            const valid = await isUsableCoverUrl(normalized.coverImageUrl);

            return valid
              ? normalized
              : { ...normalized, coverImageUrl: null };
          }
        )
      );

    return checked.filter(
      Boolean
    );
  };

// ============================================================
// OPEN LIBRARY SEARCH
// ============================================================

const searchOpenLibrary = async (query) => {
  const url = new URL(
    "https://openlibrary.org/search.json"
  );

  url.searchParams.set("q", query);
  url.searchParams.set("limit", "20");

  url.searchParams.set(
    "fields",
    OPEN_LIBRARY_FIELDS
  );

  try {
    const controller = new AbortController();

    const timeout = setTimeout(() => {
      controller.abort();
    }, 10000);

    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "User-Agent":
          "LIBRIS-Digital-Library/1.0 (local development)",
      },
      redirect: "follow",
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(
        `Open Library returned ${response.status}`
      );
    }

    const data = await response.json();

    const books = safeArray(data.docs).map(
      normalizeOpenLibraryBook
    );

    return books;
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error(
        "Open Library request timed out"
      );
    }

    throw new Error(
      `Open Library request failed: ${error.message}`
    );
  }
};

// ============================================================
// GOOGLE BOOKS SEARCH
// ============================================================

const searchGoogleBooks = async (query) => {
  const url = new URL(
    "https://www.googleapis.com/books/v1/volumes"
  );

  url.searchParams.set("q", query);
  url.searchParams.set("maxResults", "20");
  url.searchParams.set("printType", "books");
  url.searchParams.set("orderBy", "relevance");

  const apiKey =
    process.env.GOOGLE_BOOKS_API_KEY ||
    process.env.GOOGLE_BOOKS_KEY ||
    "";

  if (apiKey) {
    url.searchParams.set("key", apiKey);
  }

  try {
    const controller = new AbortController();

    const timeout = setTimeout(() => {
      controller.abort();
    }, 10000);

    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "User-Agent":
          "LIBRIS-Digital-Library/1.0",
      },
      redirect: "follow",
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (response.status === 429) {
      console.warn(
        "GOOGLE BOOKS: rate limit reached - using other providers"
      );

      return [];
    }

    if (!response.ok) {
      throw new Error(
        `Google Books returned ${response.status}`
      );
    }

    const data = await response.json();

    return safeArray(data.items).map(
      normalizeGoogleBook
    );
  } catch (error) {
    if (error.name === "AbortError") {
      console.warn(
        "GOOGLE BOOKS: request timed out"
      );

      return [];
    }

    console.warn(
      "GOOGLE BOOKS: unavailable:",
      error.message
    );

    return [];
  }
};

// ============================================================
// GET BOOKS BY LIBRARY
// ============================================================

export const getBooksByLibrary =
  asyncHandler(
    async (req, res) => {
      const {
        libraryId,
      } = req.params;

      const library =
        await Library.findById(
          libraryId
        );

      if (!library) {
        res.status(404);

        throw new Error(
          "Library not found"
        );
      }

      const books =
        await Book.find({
          library:
            libraryId,
        });

      const normalizedBooks =
        await filterBooksWithWorkingCovers(
          books
        );

      res.status(200).json({
        success: true,
        totalBooks:
          normalizedBooks.length,
        books:
          normalizedBooks,
      });
    }
  );

// ============================================================
// ADD BOOK
// ============================================================

export const addBook =
  asyncHandler(
    async (req, res) => {
      const {
        libraryId,
      } = req.params;

      const {
        title,
        author,
        isbn,
        category,
        description,
        summary,
        yearOfPublication,
        coverImageUrl,
        readUrl,
        infoUrl,
        rating,
        isMustRead,
        quantity,
      } = req.body;

      const library =
        await Library.findById(
          libraryId
        );

      if (!library) {
        res.status(404);

        throw new Error(
          "Library not found"
        );
      }

      const existingBook =
        await Book.findOne({
          isbn,
          library:
            libraryId,
        });

      if (existingBook) {
        res.status(400);

        throw new Error(
          "Book with this ISBN already exists in this library"
        );
      }

      const availability =
        quantity > 0
          ? "available"
          : "outOfStock";

      const book =
        await Book.create({
          title,
          author,
          isbn,
          category,
          description,
          summary,
          yearOfPublication,

          coverImageUrl:
            coverImageUrl ||
            getCoverUrl({
              isbn,
            }),

          readUrl,

          infoUrl,

          rating:
            typeof rating ===
            "number"
              ? rating
              : 0,

          isMustRead:
            Boolean(
              isMustRead
            ),

          quantity:
            Number(
              quantity
            ) || 0,

          availability,

          addedBy:
            req.user._id,

          library:
            libraryId,
        });

      const populatedBook =
        await book.populate(
          "library",
          "name"
        );

      const responseBook =
        normalizeLocalBook(
          populatedBook
        );

      res.status(201).json({
        success: true,

        message:
          `Book "${populatedBook.title}" added successfully to ${library.name}`,

        book:
          responseBook,
      });
    }
  );

// ============================================================
// GET SINGLE BOOK
// ============================================================

export const getBookById =
  asyncHandler(
    async (req, res) => {
      const bookId =
        req.params.bookId;

      if (
        !mongoose.Types.ObjectId.isValid(
          bookId
        )
      ) {
        res.status(400).json({
          success: false,
          message:
            "Invalid book ID format",
        });

        return;
      }

      const book =
        await Book.findById(
          bookId
        ).populate(
          "library",
          "name location"
        );

      if (!book) {
        res.status(404);

        throw new Error(
          "Book not found"
        );
      }

      const normalizedBook =
        normalizeLocalBook(
          book
        );

      const similarBooks =
        await Book.find({
          category:
            book.category,

          _id: {
            $ne:
              book._id,
          },
        })
          .limit(5)
          .select(
            "title author category coverImageUrl isbn rating"
          );

      const normalizedSimilarBooks =
        await filterBooksWithWorkingCovers(
          similarBooks
        );

      res.status(200).json({
        success: true,

        book:
          normalizedBook,

        similarBooks:
          normalizedSimilarBooks,
      });
    }
  );

// ============================================================
// LOCAL SEARCH
// ============================================================

export const localSearch =
  async (
    req,
    res
  ) => {
    try {
      const {
        query,
        libraryId,
      } = req.query;

      if (
        !query ||
        !libraryId
      ) {
        return res
          .status(400)
          .json({
            success: false,
            message:
              "Missing query or library ID",
          });
      }

      const books =
        await Book.find({
          library:
            libraryId,

          $or: [
            {
              title: {
                $regex:
                  query,
                $options:
                  "i",
              },
            },

            {
              author: {
                $regex:
                  query,
                $options:
                  "i",
              },
            },

            {
              category: {
                $regex:
                  query,
                $options:
                  "i",
              },
            },
          ],
        })
          .populate(
            "library",
            "name location"
          )
          .select(
            "title author isbn category coverImageUrl quantity availability library rating"
          );

      const normalizedBooks =
        await filterBooksWithWorkingCovers(
          books
        );

      res.json({
        success: true,
        books:
          normalizedBooks,
      });
    } catch (error) {
      console.error(
        "Error in local search:",
        error
      );

      res.status(500).json({
        success: false,
        message:
          "Error searching books",
      });
    }
  };

// ============================================================
// GLOBAL SEARCH
// HOME PAGE SEARCH ONLY
//
// IMPORTANT:
// This does NOT use filterBooksWithWorkingCovers().
// That filter belongs to the Books section.
// ============================================================

export const globalSearch =
  async (req, res) => {
    try {
      const query =
        String(
          req.query.query ||
            ""
        ).trim();

      if (!query) {
        return res.status(400).json({
          success: false,
          message:
            "Missing search query",
        });
      }

      console.log(
        `HOME SEARCH: "${query}"`
      );

      // --------------------------------------------------------
      // LOCAL LIBRIS SEARCH
      // --------------------------------------------------------

      let localBooks = [];

      try {
        localBooks =
          await Book.find({
            $or: [
              {
                title: {
                  $regex:
                    query,
                  $options:
                    "i",
                },
              },

              {
                author: {
                  $regex:
                    query,
                  $options:
                    "i",
                },
              },

              {
                category: {
                  $regex:
                    query,
                  $options:
                    "i",
                },
              },

              {
                isbn: {
                  $regex:
                    query,
                  $options:
                    "i",
                },
              },
            ],
          })
            .populate(
              "library",
              "name location"
            )
            .select(
              "title author isbn category coverImageUrl quantity availability library rating readUrl infoUrl"
            )
            .limit(20)
            .lean();
      } catch (error) {
        console.error(
          "LOCAL SEARCH ERROR:",
          error.message
        );

        localBooks = [];
      }

      localBooks =
        localBooks.map(
          (book) => ({
            ...book,

            _id:
              String(
                book._id
              ),

            source:
              "local",

            copiesAvailable:
              Number(
                book.quantity ||
                  0
              ),
          })
        );

      // --------------------------------------------------------
      // OPEN LIBRARY
      // --------------------------------------------------------

      let openLibraryBooks = [];

      try {
        openLibraryBooks =
          await searchOpenLibrary(
            query
          );

        console.log(
          `OPEN LIBRARY RESULTS: ${openLibraryBooks.length}`
        );
      } catch (error) {
        console.error(
          "OPEN LIBRARY ERROR:",
          error.message
        );
      }

      // --------------------------------------------------------
      // GOOGLE BOOKS
      // --------------------------------------------------------

      let googleBooks = [];

      try {
        googleBooks =
          await searchGoogleBooks(
            query
          );

        console.log(
          `GOOGLE BOOKS RESULTS: ${googleBooks.length}`
        );
      } catch (error) {
        console.error(
          "GOOGLE BOOKS ERROR:",
          error.message
        );
      }

      // --------------------------------------------------------
      // COMBINE
      // --------------------------------------------------------

      const combined = [
        ...localBooks,
        ...openLibraryBooks,
        ...googleBooks,
      ];

      // --------------------------------------------------------
      // REMOVE DUPLICATE EXTERNAL BOOKS
      // --------------------------------------------------------

      const seen =
        new Set();

      const results =
        combined.filter(
          (book) => {
            const title =
              String(
                book.title ||
                  ""
              )
                .toLowerCase()
                .trim();

            const author =
              String(
                book.author ||
                  ""
              )
                .toLowerCase()
                .trim();

            if (!title) {
              return false;
            }

            if (
              book.source ===
              "local"
            ) {
              return true;
            }

            const key =
              `${title}|${author}`;

            if (
              seen.has(key)
            ) {
              return false;
            }

            seen.add(key);

            return true;
          }
        );

      console.log(
        `HOME SEARCH TOTAL: ${results.length}`
      );

      return res.status(200).json({
        success: true,

        query,

        count:
          results.length,

        books:
          results.slice(
            0,
            40
          ),

        providers: {
          local:
            localBooks.length >
            0,

          openLibrary:
            openLibraryBooks.length >
            0,

          googleBooks:
            googleBooks.length >
            0,
        },
      });
    } catch (error) {
      console.error(
        "GLOBAL SEARCH ERROR:",
        error
      );

      return res.status(500).json({
        success: false,

        message:
          "Error searching books",

        books: [],
      });
    }
  };

// ============================================================
// UPDATE BOOK
// ============================================================

export const updateBook =
  async (
    req,
    res
  ) => {
    try {
      const {
        bookId,
      } = req.params;

      const updatedBook =
        await Book.findByIdAndUpdate(
          bookId,
          req.body,
          {
            new: true,
            runValidators:
              true,
          }
        ).populate(
          "library",
          "name location"
        );

      if (!updatedBook) {
        return res
          .status(404)
          .json({
            success: false,
            message:
              "Book not found",
          });
      }

      const normalizedBook =
        normalizeLocalBook(
          updatedBook
        );

      res.status(200).json({
        success: true,

        message:
          "Book updated successfully",

        book:
          normalizedBook,
      });
    } catch (error) {
      console.error(
        "Update Error:",
        error
      );

      res.status(500).json({
        success: false,

        message:
          "Failed to update book",

        error:
          error.message,
      });
    }
  };

// ============================================================
// DELETE BOOK
// ============================================================

export const deleteBook =
  async (
    req,
    res
  ) => {
    try {
      const {
        bookId,
      } = req.params;

      const deletedBook =
        await Book.findByIdAndDelete(
          bookId
        );

      if (!deletedBook) {
        return res
          .status(404)
          .json({
            success: false,
            message:
              "Book not found",
          });
      }

      res.status(200).json({
        success: true,

        message:
          "Book deleted successfully",
      });
    } catch (error) {
      console.error(
        "Delete Error:",
        error
      );

      res.status(500).json({
        success: false,

        message:
          "Failed to delete book",
      });
    }
  };

// ============================================================
// BOOK DISCOVERY HELPERS
// ============================================================

const getBookCategoriesForUser =
  (user) => {
    const books = [
      ...(user?.wishlist ||
        []),

      ...(user?.currentlyBorrowedBooks ||
        []),

      ...(user?.previouslyBorrowedBooks ||
        []),
    ]
      .map(
        (item) =>
          item?.book
      )
      .filter(Boolean);

    const counts =
      new Map();

    for (const book of books) {
      if (!book.category) {
        continue;
      }

      counts.set(
        book.category,
        (counts.get(
          book.category
        ) || 0) + 1
      );
    }

    return [
      ...counts.entries(),
    ]
      .sort(
        (a, b) =>
          b[1] - a[1]
      )
      .map(
        ([category]) =>
          category
      );
  };

// ============================================================
// TAKE UNIQUE BOOKS
// ============================================================

const takeUniqueBooks = (
  books,
  usedIds,
  limit = 8
) => {
  const result = [];

  for (const book of books) {
    const id =
      String(
        book._id
      );

    if (
      usedIds.has(id)
    ) {
      continue;
    }

    usedIds.add(id);

    result.push(
      normalizeLocalBook(
        book
      )
    );

    if (
      result.length >=
      limit
    ) {
      break;
    }
  }

  return result;
};

// ============================================================
// BOOK DISCOVERY
// ============================================================

export const getBookDiscovery =
  asyncHandler(
    async (
      req,
      res
    ) => {
      const [
        recent,
        available,
        trending,
      ] =
        await Promise.all([
          Book.find()
            .populate(
              "library",
              "name location"
            )
            .sort({
              createdAt:
                -1,
            })
            .limit(10),

          Book.find({
            availability:
              "available",

            quantity: {
              $gt: 0,
            },
          })
            .populate(
              "library",
              "name location"
            )
            .sort({
              createdAt:
                -1,
            })
            .limit(10),

          Book.find()
            .populate(
              "library",
              "name location"
            )
            .sort({
              createdAt:
                -1,
            })
            .limit(10),
        ]);

      const [
        recentWithCovers,
        availableWithCovers,
        trendingWithCovers,
      ] =
        await Promise.all([
          filterBooksWithWorkingCovers(
            recent
          ),

          filterBooksWithWorkingCovers(
            available
          ),

          filterBooksWithWorkingCovers(
            trending
          ),
        ]);

      res.status(200).json({
        success: true,

        recent:
          recentWithCovers,

        available:
          availableWithCovers,

        trending:
          trendingWithCovers,
      });
    }
  );

// ============================================================
// INTELLIGENT DISCOVERY FEED
// ============================================================

export const getBooksFeed = asyncHandler(async (req, res) => {
  // ----------------------------------------------------------
  // USER PROFILE
  // ----------------------------------------------------------

  const user = await User.findById(req.user._id)
    .populate("wishlist")
    .populate("currentlyBorrowedBooks.book")
    .populate("previouslyBorrowedBooks.book");

  // ----------------------------------------------------------
  // CATALOG
  // ----------------------------------------------------------

  const allBooksRaw = await Book.find({})
    .populate("library", "name location")
    .lean();

  const allBooks = allBooksRaw.map(
    normalizeLocalBook
  );

  const availableBooks = allBooks.filter(
    (book) =>
      book.availability === "available" &&
      Number(book.quantity || 0) > 0
  );

  // ----------------------------------------------------------
  // ACTUAL READING BEHAVIOR
  //
  // This is the important connection.
  //
  // ReadingProgress contains:
  // - books the user has actually opened
  // - progress
  // - completion
  // - time spent
  // - activity dates
  // - last read date
  // - reading status
  //
  // This information is now passed into recommendationService.
  // ----------------------------------------------------------

  let readingProgress = [];

  try {
    readingProgress =
      await ReadingProgress.find({
        user: req.user._id,
      })
        .sort({
          lastReadAt: -1,
        })
        .lean();

    console.log(
      `RECOMMENDATION HISTORY: ${readingProgress.length} reading records`
    );
  } catch (error) {
    console.error(
      "READING HISTORY LOAD ERROR:",
      error.message
    );

    readingProgress = [];
  }

  // ----------------------------------------------------------
  // BUILD PERSONALIZED PROFILE
  //
  // BEFORE:
  // buildUserProfile(user)
  //
  // NOW:
  // buildUserProfile(
  //   user,
  //   readingProgress,
  //   allBooks
  // )
  //
  // This lets the recommendation engine learn from actual
  // reading behavior instead of relying only on wishlist /
  // borrowed books / onboarding data.
  // ----------------------------------------------------------

  const profile = buildUserProfile(
    user || {},
    readingProgress,
    allBooks
  );

  // ----------------------------------------------------------
  // OWNED / ALREADY INTERACTED BOOKS
  //
  // These are excluded from discovery recommendations where
  // appropriate, while their metadata can still influence the
  // user's behavioral profile.
  // ----------------------------------------------------------

  const ownedIds = new Set([
    ...(user?.wishlist || []).map(
      (book) =>
        String(book?._id)
    ),

    ...(user?.currentlyBorrowedBooks || []).map(
      (item) =>
        String(item?.book?._id)
    ),

    ...(user?.previouslyBorrowedBooks || []).map(
      (item) =>
        String(item?.book?._id)
    ),
  ]);

  // Also identify books that have been read through the
  // ReadingProgress system.
  //
  // We don't add these to ownedIds because the recommendation
  // engine still needs their metadata for behavioral learning.
  const readingHistoryIds = new Set(
    readingProgress
      .map((item) => String(item?.bookKey || ""))
      .filter(Boolean)
  );

  const discoveryPool =
    allBooks.filter(
      (book) =>
        !ownedIds.has(
          String(book._id)
        )
    );

  const usedIds = new Set();

  // ----------------------------------------------------------
  // SECTION HELPER
  // ----------------------------------------------------------

  const takeSection = (
    pool,
    options = {}
  ) => {
    const {
      limit = 6,
      contextBook = null,
      profileOverride = profile,
      excludeUsed = true,
    } = options;

    const excluded =
      excludeUsed
        ? usedIds
        : new Set();

    const result =
      diversifyRankedBooks(
        pool,
        profileOverride,
        contextBook,
        limit,
        excluded
      );

    result.forEach(
      (book) =>
        usedIds.add(
          String(book._id)
        )
    );

    return result.map(
      normalizeLocalBook
    );
  };

  // ==========================================================
  // 1. FOR YOU
  //
  // This is now behavior-aware.
  //
  // If the user has actual reading history, recommendations
  // are based on what they have really been reading.
  // ==========================================================

  const personalizedPool =
    profile.hasOnboarding ||
    profile.hasHistory ||
    readingProgress.length > 0
      ? getProfileRelevantBooks(
          discoveryPool,
          profile
        )
      : discoveryPool;

  const recommended =
    takeSection(
      personalizedPool,
      {
        limit: 6,
      }
    );

  // ==========================================================
  // 2. TRENDING
  //
  // Independent of personal reading history.
  // ==========================================================

  const trendingPool =
    [...discoveryPool].sort(
      (a, b) => {
        const aHistory =
          Array.isArray(
            a.usersHistory
          )
            ? a.usersHistory.length
            : 0;

        const bHistory =
          Array.isArray(
            b.usersHistory
          )
            ? b.usersHistory.length
            : 0;

        const aScore =
          aHistory * 16 +
          Number(
            a.rating || 0
          ) * 8 +
          Number(
            a.popularityScore ||
              0
          ) +
          recencyScore(a);

        const bScore =
          bHistory * 16 +
          Number(
            b.rating || 0
          ) * 8 +
          Number(
            b.popularityScore ||
              0
          ) +
          recencyScore(b);

        return (
          bScore -
          aScore
        );
      }
    );

  const trending =
    takeSection(
      trendingPool,
      {
        limit: 6,

        profileOverride: {
          preferredCategories: [],
          preferredAuthors: [],
          preferredThemes: [],
          preferredTopics: [],
          preferredSkills: [],
        },
      }
    );

  // ==========================================================
  // 3. BECAUSE YOU LIKED THIS
  //
  // Uses behavioral profile.
  //
  // ReadingProgress is now part of profile.hasHistory and
  // profile behavioral signals.
  // ==========================================================

  const becausePool =
    profile.hasHistory ||
    readingProgress.length > 0
      ? getProfileRelevantBooks(
          discoveryPool,
          profile
        )
      : [];

  const becauseYouLiked =
    profile.hasHistory ||
    readingProgress.length > 0
      ? takeSection(
          becausePool,
          {
            limit: 6,
          }
        )
      : [];

  // ==========================================================
  // 4. POPULAR IN YOUR STRONGEST GENRE
  // ==========================================================

  const favoriteCategory =
    profile.preferredCategories?.[0] ||
    null;

  const popularInGenrePool =
    favoriteCategory
      ? discoveryPool
          .filter(
            (book) =>
              String(
                book.category
              ).toLowerCase() ===
              String(
                favoriteCategory
              ).toLowerCase()
          )
          .sort(
            (a, b) =>
              Number(
                b.rating || 0
              ) *
                12 +
              Number(
                b.popularityScore ||
                  0
              ) -
              (Number(
                a.rating || 0
              ) *
                12 +
                Number(
                  a.popularityScore ||
                    0
                ))
          )
      : [];

  const popularInGenre =
    takeSection(
      popularInGenrePool,
      {
        limit: 6,

        profileOverride: {
          preferredCategories:
            [
              favoriteCategory,
            ].filter(Boolean),

          preferredAuthors: [],

          preferredThemes: [],
        },
      }
    );

  // ==========================================================
  // 5. MUST READ
  // ==========================================================

  const mustRead =
    takeSection(
      discoveryPool.filter(
        (book) =>
          book.isMustRead
      ),
      {
        limit: 6,

        profileOverride: {
          preferredCategories: [],
          preferredAuthors: [],
          preferredThemes: [],
        },
      }
    );

  // ==========================================================
  // 6. FRESH ARRIVALS
  // ==========================================================

  const freshPool =
    [...discoveryPool]
      .sort(
        (a, b) =>
          new Date(
            b.createdAt || 0
          ) -
          new Date(
            a.createdAt || 0
          )
      )
      .filter(
        (book) =>
          Number(
            book.rating || 0
          ) >= 4.0
      );

  const fresh =
    takeSection(
      freshPool,
      {
        limit: 6,

        profileOverride: {
          preferredCategories: [],
          preferredAuthors: [],
          preferredThemes: [],
        },
      }
    );

  // ==========================================================
  // 7. HIDDEN GEMS
  // ==========================================================

  const hiddenGemsPool =
    discoveryPool
      .filter(
        (book) =>
          !book.isMustRead &&
          Number(
            book.rating || 0
          ) >= 4.1
      )
      .sort(
        (a, b) => {
          const aHistory =
            Array.isArray(
              a.usersHistory
            )
              ? a.usersHistory.length
              : 0;

          const bHistory =
            Array.isArray(
              b.usersHistory
            )
              ? b.usersHistory.length
              : 0;

          const aGem =
            Number(
              a.rating || 0
            ) *
              18 -
            aHistory * 4 +
            20;

          const bGem =
            Number(
              b.rating || 0
            ) *
              18 -
            bHistory * 4 +
            20;

          return (
            bGem -
            aGem
          );
        }
      );

  const hiddenGems =
    takeSection(
      hiddenGemsPool,
      {
        limit: 6,

        profileOverride: {
          preferredCategories: [],
          preferredAuthors: [],
          preferredThemes: [],
        },
      }
    );

  // ==========================================================
  // 8. AVAILABLE NOW
  // ==========================================================

  const availableNow =
    takeSection(
      availableBooks.filter(
        (book) =>
          !ownedIds.has(
            String(book._id)
          )
      ),
      {
        limit: 6,
        profileOverride:
          profile,
      }
    );

  // ==========================================================
  // SURPRISE ME
  // ==========================================================

  const surprisePool =
    discoveryPool.filter(
      (book) =>
        !usedIds.has(
          String(book._id)
        )
    );

  const surpriseMe =
    surprisePool.length
      ? normalizeLocalBook(
          surprisePool[
            Math.floor(
              Math.random() *
                surprisePool.length
            )
          ]
        )
      : null;

  // ==========================================================
  // RESPONSE
  // ==========================================================

  res.status(200).json({
    success: true,

    recommended,

    trending,

    becauseYouLiked,

    popularInGenre,

    mustRead,

    fresh,

    hiddenGems,

    availableNow,

    surpriseMe,

    meta: {
      totalBooks:
        allBooks.length,

      availableBooks:
        availableBooks.length,

      personalized:
        Boolean(
          profile.hasHistory ||
          readingProgress.length > 0
        ),

      readingHistoryCount:
        readingProgress.length,

      readingHistoryBooks:
        readingHistoryIds.size,

      preferredCategories:
        profile.preferredCategories,

      preferredAuthors:
        profile.preferredAuthors,

      preferredThemes:
        profile.preferredThemes,

      preferredTopics:
        profile.preferredTopics,

      preferredSkills:
        profile.preferredSkills,

      catalogHealth: {
        categories:
          new Set(
            allBooks
              .map(
                (book) =>
                  book.category
              )
              .filter(Boolean)
          ).size,

        authors:
          new Set(
            allBooks
              .map(
                (book) =>
                  book.author
              )
              .filter(Boolean)
          ).size,

        languages:
          new Set(
            allBooks
              .map(
                (book) =>
                  book.language
              )
              .filter(Boolean)
          ).size,
      },
    },
  });
});

// ============================================================
// RECENCY SCORE
// ============================================================

const recencyScore = (
  book
) => {
  const created =
    new Date(
      book?.createdAt || 0
    ).getTime();

  if (!created) {
    return 0;
  }

  const ageDays =
    Math.max(
      0,
      (Date.now() -
        created) /
        86400000
    );

  return Math.max(
    0,
    25 -
      ageDays /
        12
  );
};