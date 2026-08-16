import asyncHandler from "express-async-handler";
import Library from "../models/library.js";
import Book from "../models/book.js";
import mongoose from "mongoose";
import User from "../models/user.js";

// ============================================================
// EXTERNAL BOOK API HELPERS
// ============================================================

const OPEN_LIBRARY_FIELDS =
  "key,title,author_name,cover_i,first_publish_year,isbn,edition_key,has_fulltext,public_scan_b,ia,subject";

const safeArray = (value) => (Array.isArray(value) ? value : []);

// ------------------------------------------------------------
// COVER IMAGE HELPER
// ------------------------------------------------------------
// If a book does not have a stored coverImageUrl, we create
// a permanent fallback using its ISBN.
//
// This means old books and newly-added books can still display
// covers without manually entering cover URLs.
// ------------------------------------------------------------

const getCoverUrl = (book) => {
  if (book?.coverImageUrl && String(book.coverImageUrl).trim()) {
    return book.coverImageUrl;
  }

  if (book?.isbn) {
    const cleanIsbn = String(book.isbn).replace(/[^0-9Xx]/g, "");

    if (cleanIsbn) {
      return `https://covers.openlibrary.org/isbn/${cleanIsbn}-L.jpg`;
    }
  }

  return null;
};

// ------------------------------------------------------------
// NORMALIZE LOCAL BOOK
// ------------------------------------------------------------

const normalizeLocalBook = (book) => {
  const object = book?.toObject ? book.toObject() : { ...book };

  object.coverImageUrl = getCoverUrl(object);

  return object;
};

// ------------------------------------------------------------
// NORMALIZE OPEN LIBRARY BOOK
// ------------------------------------------------------------

const normalizeOpenLibraryBook = (item) => {
  const workId = item.key?.replace("/works/", "") || "";
  const title = item.title || "Untitled";
  const author = safeArray(item.author_name)[0] || "Unknown author";
  const iaId = safeArray(item.ia)[0];

  const isbn =
    safeArray(item.isbn)[0] ||
    safeArray(item.edition_key)[0] ||
    null;

  let coverImageUrl = null;

  if (item.cover_i) {
    coverImageUrl = `https://covers.openlibrary.org/b/id/${item.cover_i}-L.jpg`;
  } else if (isbn) {
    const cleanIsbn = String(isbn).replace(/[^0-9Xx]/g, "");

    if (cleanIsbn) {
      coverImageUrl = `https://covers.openlibrary.org/isbn/${cleanIsbn}-L.jpg`;
    }
  }

  return {
    _id: `openlibrary:${workId || encodeURIComponent(title)}`,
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

    readUrl: iaId
      ? `https://archive.org/details/${encodeURIComponent(iaId)}`
      : workId
        ? `https://openlibrary.org/works/${workId}`
        : `https://openlibrary.org/search?q=${encodeURIComponent(title)}`,

    infoUrl: workId
      ? `https://openlibrary.org/works/${workId}`
      : `https://openlibrary.org/search?q=${encodeURIComponent(title)}`,

    library: null,

    copiesAvailable: null,

    availability:
      item.has_fulltext || item.public_scan_b
        ? "online"
        : "catalog",
  };
};

// ------------------------------------------------------------
// NORMALIZE GOOGLE BOOK
// ------------------------------------------------------------

const normalizeGoogleBook = (item) => {
  const info = item.volumeInfo || {};
  const access = item.accessInfo || {};

  const title = info.title || "Untitled";

  let coverImageUrl =
    info.imageLinks?.thumbnail ||
    info.imageLinks?.smallThumbnail ||
    null;

  // Google sometimes returns HTTP image URLs.
  // Convert them to HTTPS.
  if (coverImageUrl) {
    coverImageUrl = coverImageUrl.replace(/^http:\/\//i, "https://");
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
        (identifier) => identifier.type === "ISBN_13"
      )?.identifier ||
      safeArray(info.industryIdentifiers).find(
        (identifier) => identifier.type === "ISBN_10"
      )?.identifier ||
      null,

    category:
      safeArray(info.categories)[0] ||
      "Book",

    yearOfPublication:
      info.publishedDate
        ? Number.parseInt(info.publishedDate.slice(0, 4), 10) || null
        : null,

    coverImageUrl,

    readUrl:
      access.webReaderLink ||
      info.previewLink ||
      info.infoLink ||
      null,

    infoUrl:
      info.infoLink ||
      info.previewLink ||
      null,

    library: null,

    copiesAvailable: null,

    availability:
      access.viewability === "ALL_PAGES"
        ? "online"
        : access.viewability
          ? "preview"
          : "catalog",
  };
};

// ============================================================
// OPEN LIBRARY SEARCH
// ============================================================

const searchOpenLibrary = async (query) => {
  const url = new URL(
    "https://openlibrary.org/search.json"
  );

  url.searchParams.set("q", query);
  url.searchParams.set("limit", "12");
  url.searchParams.set("fields", OPEN_LIBRARY_FIELDS);

  const response = await fetch(url, {
    headers: {
      "User-Agent":
        "LIBRIS-Digital-Library/1.0 (book-search)",
    },
  });

  if (!response.ok) {
    throw new Error(
      `Open Library returned ${response.status}`
    );
  }

  const data = await response.json();

  return safeArray(data.docs).map(
    normalizeOpenLibraryBook
  );
};

// ============================================================
// GOOGLE BOOKS SEARCH
// ============================================================

const searchGoogleBooks = async (query) => {
  const url = new URL(
    "https://www.googleapis.com/books/v1/volumes"
  );

  url.searchParams.set("q", query);
  url.searchParams.set("maxResults", "12");
  url.searchParams.set("printType", "books");
  url.searchParams.set("orderBy", "relevance");

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(
      `Google Books returned ${response.status}`
    );
  }

  const data = await response.json();

  return safeArray(data.items).map(
    normalizeGoogleBook
  );
};

// ============================================================
// GET BOOKS BY LIBRARY
// ============================================================

export const getBooksByLibrary = asyncHandler(
  async (req, res) => {
    const { libraryId } = req.params;

    const library = await Library.findById(libraryId);

    if (!library) {
      res.status(404);
      throw new Error("Library not found");
    }

    const books = await Book.find({
      library: libraryId,
    });

    const normalizedBooks = books.map(
      normalizeLocalBook
    );

    res.status(200).json({
      success: true,
      totalBooks: normalizedBooks.length,
      books: normalizedBooks,
    });
  }
);

// ============================================================
// ADD BOOK
// ============================================================

export const addBook = asyncHandler(
  async (req, res) => {
    const { libraryId } = req.params;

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

    const library = await Library.findById(
      libraryId
    );

    if (!library) {
      res.status(404);
      throw new Error("Library not found");
    }

    const existingBook = await Book.findOne({
      isbn,
      library: libraryId,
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

    const book = await Book.create({
      title,
      author,
      isbn,
      category,
      description,
      summary,
      yearOfPublication,

      // Store provided cover if available.
      // Otherwise automatically generate from ISBN.
      coverImageUrl:
        coverImageUrl ||
        getCoverUrl({ isbn }),

      readUrl,
      infoUrl,

      rating:
        typeof rating === "number"
          ? rating
          : 0,

      isMustRead:
        Boolean(isMustRead),

      quantity:
        Number(quantity) || 0,

      availability,

      addedBy: req.user._id,

      library: libraryId,
    });

    const populatedBook =
      await book.populate(
        "library",
        "name"
      );

    const responseBook =
      normalizeLocalBook(populatedBook);

    res.status(201).json({
      success: true,

      message: `Book "${populatedBook.title}" added successfully to ${library.name}`,

      book: responseBook,
    });
  }
);

// ============================================================
// GET SINGLE BOOK
// ============================================================

export const getBookById = asyncHandler(
  async (req, res) => {
    const bookId = req.params.bookId;

    if (
      !mongoose.Types.ObjectId.isValid(
        bookId
      )
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid book ID format",
      });

      return;
    }

    const book =
      await Book.findById(bookId)
        .populate(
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
      normalizeLocalBook(book);

    const similarBooks =
      await Book.find({
        category: book.category,
        _id: {
          $ne: book._id,
        },
      })
        .limit(5)
        .select(
          "title author category coverImageUrl isbn rating"
        );

    const normalizedSimilarBooks =
      similarBooks.map(
        normalizeLocalBook
      );

    res.status(200).json({
      success: true,

      book: normalizedBook,

      similarBooks:
        normalizedSimilarBooks,
    });
  }
);

// ============================================================
// LOCAL SEARCH
// ============================================================

export const localSearch = async (
  req,
  res
) => {
  try {
    const {
      query,
      libraryId,
    } = req.query;

    if (!query || !libraryId) {
      return res.status(400).json({
        success: false,
        message:
          "Missing query or library ID",
      });
    }

    const books =
      await Book.find({
        library: libraryId,

        $or: [
          {
            title: {
              $regex: query,
              $options: "i",
            },
          },

          {
            author: {
              $regex: query,
              $options: "i",
            },
          },

          {
            category: {
              $regex: query,
              $options: "i",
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
      books.map(
        normalizeLocalBook
      );

    res.json({
      success: true,
      books: normalizedBooks,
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
// ============================================================

export const globalSearch = async (
  req,
  res
) => {
  try {
    const query = String(
      req.query.query || ""
    ).trim();

    if (!query) {
      return res.status(400).json({
        success: false,
        message:
          "Missing search query",
      });
    }

    const localBooksPromise =
      Book.find({
        $or: [
          {
            title: {
              $regex: query,
              $options: "i",
            },
          },

          {
            author: {
              $regex: query,
              $options: "i",
            },
          },

          {
            category: {
              $regex: query,
              $options: "i",
            },
          },

          {
            isbn: {
              $regex: query,
              $options: "i",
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
        )
        .limit(20)
        .lean();

    const [
      localResult,
      openLibraryResult,
      googleResult,
    ] = await Promise.allSettled([
      localBooksPromise,
      searchOpenLibrary(query),
      searchGoogleBooks(query),
    ]);

    const localBooks =
      localResult.status ===
      "fulfilled"
        ? localResult.value.map(
            (book) => ({
              ...book,

              _id: String(
                book._id
              ),

              source: "local",

              coverImageUrl:
                getCoverUrl(book),

              copiesAvailable:
                book.quantity ?? 0,

              readUrl: null,

              infoUrl: null,
            })
          )
        : [];

    const openLibraryBooks =
      openLibraryResult.status ===
      "fulfilled"
        ? openLibraryResult.value
        : [];

    const googleBooks =
      googleResult.status ===
      "fulfilled"
        ? googleResult.value
        : [];

    const results = [
      ...localBooks,
      ...openLibraryBooks,
      ...googleBooks,
    ];

    const seen = new Set();

    const deduped =
      results.filter((book) => {
        const key =
          `${String(book.title)
            .toLowerCase()
            .trim()}|${String(
            book.author
          )
            .toLowerCase()
            .trim()}`;

        if (
          book.source === "local"
        ) {
          return true;
        }

        if (seen.has(key)) {
          return false;
        }

        seen.add(key);

        return true;
      });

    res.json({
      success: true,

      query,

      count:
        deduped.length,

      books:
        deduped.slice(0, 40),

      providers: {
        local:
          localResult.status ===
          "fulfilled",

        openLibrary:
          openLibraryResult.status ===
          "fulfilled",

        googleBooks:
          googleResult.status ===
          "fulfilled",
      },
    });
  } catch (error) {
    console.error(
      "Error in global search:",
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
// UPDATE BOOK
// ============================================================

export const updateBook = async (
  req,
  res
) => {
  try {
    const { bookId } =
      req.params;

    const updatedBook =
      await Book.findByIdAndUpdate(
        bookId,
        req.body,
        {
          new: true,
          runValidators: true,
        }
      ).populate(
        "library",
        "name location"
      );

    if (!updatedBook) {
      return res.status(404).json({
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

export const deleteBook = async (
  req,
  res
) => {
  try {
    const { bookId } =
      req.params;

    const deletedBook =
      await Book.findByIdAndDelete(
        bookId
      );

    if (!deletedBook) {
      return res.status(404).json({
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

// Get categories based on user's actual activity.
const getBookCategoriesForUser = (
  user
) => {
  const books = [
    ...(user?.wishlist || []),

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

// ------------------------------------------------------------
// TAKE UNIQUE BOOKS
// ------------------------------------------------------------
// This is the important part.
//
// It prevents the same book from appearing in multiple
// discovery sections.
// ------------------------------------------------------------

const takeUniqueBooks = (
  books,
  usedIds,
  limit = 8
) => {
  const result = [];

  for (const book of books) {
    const id = String(
      book._id
    );

    if (usedIds.has(id)) {
      continue;
    }

    usedIds.add(id);

    result.push(
      normalizeLocalBook(book)
    );

    if (
      result.length >= limit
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
    async (req, res) => {
      const [
        recent,
        available,
        trending,
      ] = await Promise.all([
        Book.find()
          .populate(
            "library",
            "name location"
          )
          .sort({
            createdAt: -1,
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
            createdAt: -1,
          })
          .limit(10),

        Book.find()
          .populate(
            "library",
            "name location"
          )
          .sort({
            createdAt: -1,
          })
          .limit(10),
      ]);

      res.status(200).json({
        success: true,

        recent:
          recent.map(
            normalizeLocalBook
          ),

        available:
          available.map(
            normalizeLocalBook
          ),

        trending:
          trending.map(
            normalizeLocalBook
          ),
      });
    }
  );

// ============================================================
// MAIN BOOKS FEED
// ============================================================

export const getBooksFeed =
  asyncHandler(
    async (req, res) => {
      // ------------------------------------------------------
      // GET CURRENT USER
      // ------------------------------------------------------

      const user =
        await User.findById(
          req.user._id
        )
          .populate("wishlist")
          .populate(
            "currentlyBorrowedBooks.book"
          )
          .populate(
            "previouslyBorrowedBooks.book"
          );

      // ------------------------------------------------------
      // GET ALL BOOKS
      // ------------------------------------------------------

      const allBooksRaw =
        await Book.find()
          .populate(
            "library",
            "name location"
          )
          .sort({
            createdAt: -1,
          });

      // Normalize every book.
      // This guarantees a cover URL whenever ISBN exists.
      const allBooks =
        allBooksRaw.map(
          normalizeLocalBook
        );

      // ------------------------------------------------------
      // USER HISTORY
      // ------------------------------------------------------

      const ownedIds =
        new Set([
          ...(user?.wishlist ||
            []).map(
            (book) =>
              String(
                book?._id
              )
          ),

          ...(user?.currentlyBorrowedBooks ||
            []).map(
            (item) =>
              String(
                item?.book?._id
              )
          ),

          ...(user?.previouslyBorrowedBooks ||
            []).map(
            (item) =>
              String(
                item?.book?._id
              )
          ),
        ]);

      const preferredCategories =
        getBookCategoriesForUser(
          user || {}
        );

      // ------------------------------------------------------
      // USED BOOKS
      // ------------------------------------------------------
      // Every section shares this Set.
      //
      // Once a book is displayed in one section,
      // it won't appear in another section.
      // ------------------------------------------------------

      const usedIds =
        new Set();

      // ======================================================
      // 1. RECOMMENDED FOR YOU
      // ======================================================

      const recommendedPool =
        [...allBooks]
          .filter(
            (book) =>
              !ownedIds.has(
                String(
                  book._id
                )
              )
          )
          .sort(
            (a, b) => {
              const aCategory =
                preferredCategories.includes(
                  a.category
                )
                  ? 1
                  : 0;

              const bCategory =
                preferredCategories.includes(
                  b.category
                )
                  ? 1
                  : 0;

              if (
                bCategory !==
                aCategory
              ) {
                return (
                  bCategory -
                  aCategory
                );
              }

              return (
                (b.rating || 0) -
                (a.rating || 0)
              );
            }
          );

      const recommended =
        takeUniqueBooks(
          recommendedPool,
          usedIds,
          6
        );

      // ======================================================
      // 2. TRENDING NOW
      // ======================================================

      const trendingPool =
        [...allBooks].sort(
          (a, b) => {
            const aBorrows =
              a.usersHistory
                ?.length || 0;

            const bBorrows =
              b.usersHistory
                ?.length || 0;

            if (
              bBorrows !==
              aBorrows
            ) {
              return (
                bBorrows -
                aBorrows
              );
            }

            return (
              new Date(
                b.createdAt
              ) -
              new Date(
                a.createdAt
              )
            );
          }
        );

      const trending =
        takeUniqueBooks(
          trendingPool,
          usedIds,
          6
        );

      // ======================================================
      // 3. BECAUSE YOU LIKED THIS
      // ======================================================

      let becauseYouLikedPool =
        [];

      if (
        preferredCategories.length
      ) {
        becauseYouLikedPool =
          allBooks
            .filter(
              (book) =>
                preferredCategories.includes(
                  book.category
                ) &&
                !ownedIds.has(
                  String(
                    book._id
                  )
                )
            )
            .sort(
              (a, b) =>
                (b.rating || 0) -
                (a.rating || 0)
            );
      }

      const becauseYouLiked =
        takeUniqueBooks(
          becauseYouLikedPool,
          usedIds,
          6
        );

      // ======================================================
      // 4. MUST READ
      // ======================================================

      const mustReadPool =
        allBooks
          .filter(
            (book) =>
              book.isMustRead
          )
          .sort(
            (a, b) =>
              (b.rating || 0) -
              (a.rating || 0)
          );

      const mustRead =
        takeUniqueBooks(
          mustReadPool,
          usedIds,
          6
        );

      // ======================================================
      // 5. FRESH ARRIVALS
      // ======================================================

      const freshPool =
        [...allBooks].sort(
          (a, b) =>
            new Date(
              b.createdAt
            ) -
            new Date(
              a.createdAt
            )
        );

      const fresh =
        takeUniqueBooks(
          freshPool,
          usedIds,
          6
        );

      // ======================================================
      // 6. HIDDEN GEMS
      // ======================================================

      const hiddenGemsPool =
        allBooks
          .filter(
            (book) =>
              !book.isMustRead &&
              (book.rating || 0) >=
                4.0 &&
              (book.usersHistory
                ?.length || 0) <=
                2
          )
          .sort(
            (a, b) =>
              (b.rating || 0) -
              (a.rating || 0)
          );

      const hiddenGems =
        takeUniqueBooks(
          hiddenGemsPool,
          usedIds,
          6
        );

      // ======================================================
      // 7. AVAILABLE NOW
      // ======================================================

      const availablePool =
        allBooks
          .filter(
            (book) =>
              book.availability ===
                "available" &&
              Number(
                book.quantity
              ) > 0
          )
          .sort(
            (a, b) =>
              (b.rating || 0) -
              (a.rating || 0)
          );

      const availableNow =
        takeUniqueBooks(
          availablePool,
          usedIds,
          6
        );

      // ======================================================
      // SURPRISE ME
      // ======================================================

      const surprisePool =
        allBooks.filter(
          (book) =>
            !ownedIds.has(
              String(
                book._id
              )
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

      // ======================================================
      // RESPONSE
      // ======================================================

      res.status(200).json({
        success: true,

        recommended,

        trending,

        becauseYouLiked,

        mustRead,

        fresh,

        hiddenGems,

        availableNow,

        surpriseMe,

        // Useful for debugging / frontend
        meta: {
          totalBooks:
            allBooks.length,

          personalized:
            preferredCategories.length >
            0,

          preferredCategories,
        },
      });
    }
  );