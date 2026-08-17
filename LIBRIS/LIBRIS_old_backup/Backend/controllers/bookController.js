import asyncHandler from "express-async-handler";
import Library from "../models/library.js";
import Book from "../models/book.js";
import mongoose from "mongoose";
import User from "../models/user.js";

const OPEN_LIBRARY_FIELDS =
  "key,title,author_name,cover_i,first_publish_year,isbn,edition_key,has_fulltext,public_scan_b,ia";

const safeArray = (value) => (Array.isArray(value) ? value : []);

const normalizeOpenLibraryBook = (item) => {
  const workId = item.key?.replace("/works/", "") || "";
  const title = item.title || "Untitled";
  const author = safeArray(item.author_name)[0] || "Unknown author";
  const iaId = safeArray(item.ia)[0];

  return {
    _id: `openlibrary:${workId || encodeURIComponent(title)}`,
    externalId: workId,
    source: "openlibrary",
    title,
    author,
    category: safeArray(item.subject).slice(0, 1)[0] || "Book",
    yearOfPublication: item.first_publish_year || null,
    coverImageUrl: item.cover_i
      ? `https://covers.openlibrary.org/b/id/${item.cover_i}-M.jpg`
      : null,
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
      item.has_fulltext || item.public_scan_b ? "online" : "catalog",
  };
};

const normalizeGoogleBook = (item) => {
  const info = item.volumeInfo || {};
  const access = item.accessInfo || {};
  const title = info.title || "Untitled";

  return {
    _id: `google:${item.id}`,
    externalId: item.id,
    source: "google",
    title,
    author: safeArray(info.authors)[0] || "Unknown author",
    category: safeArray(info.categories)[0] || "Book",
    yearOfPublication: info.publishedDate
      ? Number.parseInt(info.publishedDate.slice(0, 4), 10) || null
      : null,
    coverImageUrl:
      info.imageLinks?.thumbnail ||
      info.imageLinks?.smallThumbnail ||
      null,
    readUrl: access.webReaderLink || info.previewLink || info.infoLink || null,
    infoUrl: info.infoLink || info.previewLink || null,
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

const searchOpenLibrary = async (query) => {
  const url = new URL("https://openlibrary.org/search.json");
  url.searchParams.set("q", query);
  url.searchParams.set("limit", "12");
  url.searchParams.set("fields", OPEN_LIBRARY_FIELDS);

  const response = await fetch(url, {
    headers: {
      "User-Agent": "LIBRIS-Digital-Library/1.0 (book-search)",
    },
  });

  if (!response.ok) throw new Error(`Open Library returned ${response.status}`);

  const data = await response.json();
  return safeArray(data.docs).map(normalizeOpenLibraryBook);
};

const searchGoogleBooks = async (query) => {
  const url = new URL("https://www.googleapis.com/books/v1/volumes");
  url.searchParams.set("q", query);
  url.searchParams.set("maxResults", "12");
  url.searchParams.set("printType", "books");
  url.searchParams.set("orderBy", "relevance");

  const response = await fetch(url);

  if (!response.ok) throw new Error(`Google Books returned ${response.status}`);

  const data = await response.json();
  return safeArray(data.items).map(normalizeGoogleBook);
};

export const getBooksByLibrary = asyncHandler(async (req, res) => {
  const { libraryId } = req.params;

  const library = await Library.findById(libraryId);
  if (!library) {
    res.status(404);
    throw new Error("Library not found");
  }

  const books = await Book.find({ library: libraryId });

  res.status(200).json({
    success: true,
    totalBooks: books.length,
    books,
  });
});

export const addBook = asyncHandler(async (req, res) => {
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

  const library = await Library.findById(libraryId);
  if (!library) {
    res.status(404);
    throw new Error("Library not found");
  }

  const existingBook = await Book.findOne({ isbn, library: libraryId });
  if (existingBook) {
    res.status(400);
    throw new Error("Book with this ISBN already exists in this library");
  }

  const availability = quantity > 0 ? "available" : "outOfStock";

  const book = await Book.create({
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
    availability,
    addedBy: req.user._id,
    library: libraryId,
  });

  const populatedBook = await book.populate("library", "name");

  res.status(201).json({
    success: true,
    message: `Book "${populatedBook.title}" added successfully to ${library.name}`,
    book: populatedBook,
  });
});

export const getBookById = asyncHandler(async (req, res) => {
  const bookId = req.params.bookId;

  if (!mongoose.Types.ObjectId.isValid(bookId)) {
    res.status(400).json({
      success: false,
      message: "Invalid book ID format",
    });
    return;
  }

  const book = await Book.findById(bookId).populate("library", "name location");

  if (!book) {
    res.status(404);
    throw new Error("Book not found");
  }

  const similarBooks = await Book.find({
    category: book.category,
    _id: { $ne: book._id },
  })
    .limit(5)
    .select("title author category coverImageUrl");

  res.status(200).json({
    success: true,
    book,
    similarBooks,
  });
});

export const localSearch = async (req, res) => {
  try {
    const { query, libraryId } = req.query;

    if (!query || !libraryId) {
      return res.status(400).json({
        success: false,
        message: "Missing query or library ID",
      });
    }

    const books = await Book.find({
      library: libraryId,
      $or: [
        { title: { $regex: query, $options: "i" } },
        { author: { $regex: query, $options: "i" } },
        { category: { $regex: query, $options: "i" } },
      ],
    })
      .populate("library", "name location")
      .select("title author category coverImageUrl quantity availability library");

    res.json({ success: true, books });
  } catch (error) {
    console.error("Error in local search:", error);
    res.status(500).json({
      success: false,
      message: "Error searching books",
    });
  }
};

/*
  GLOBAL SEARCH
  1. Search LIBRIS' own MongoDB catalog.
  2. Search Open Library for a much larger catalog.
  3. Search Google Books for additional results and preview/read links.
  External results are marked with source=openlibrary/google and contain
  readUrl/infoUrl so the frontend can send the user to the actual provider.
*/
export const globalSearch = async (req, res) => {
  try {
    const query = String(req.query.query || "").trim();

    if (!query) {
      return res.status(400).json({
        success: false,
        message: "Missing search query",
      });
    }

    const localBooksPromise = Book.find({
      $or: [
        { title: { $regex: query, $options: "i" } },
        { author: { $regex: query, $options: "i" } },
        { category: { $regex: query, $options: "i" } },
        { isbn: { $regex: query, $options: "i" } },
      ],
    })
      .populate("library", "name location")
      .select(
        "title author isbn category coverImageUrl quantity availability library"
      )
      .limit(20)
      .lean();

    const [localResult, openLibraryResult, googleResult] =
      await Promise.allSettled([
        localBooksPromise,
        searchOpenLibrary(query),
        searchGoogleBooks(query),
      ]);

    const localBooks =
      localResult.status === "fulfilled"
        ? localResult.value.map((book) => ({
            ...book,
            _id: String(book._id),
            source: "local",
            copiesAvailable: book.quantity ?? 0,
            readUrl: null,
            infoUrl: null,
          }))
        : [];

    const openLibraryBooks =
      openLibraryResult.status === "fulfilled"
        ? openLibraryResult.value
        : [];

    const googleBooks =
      googleResult.status === "fulfilled" ? googleResult.value : [];

    // Prefer the LIBRIS copy first, then public/external catalog results.
    const results = [...localBooks, ...openLibraryBooks, ...googleBooks];

    // Remove obvious duplicate external titles/authors while keeping local
    // catalog copies separate.
    const seen = new Set();
    const deduped = results.filter((book) => {
      const key = `${String(book.title).toLowerCase().trim()}|${String(
        book.author
      )
        .toLowerCase()
        .trim()}`;

      if (book.source === "local") return true;
      if (seen.has(key)) return false;

      seen.add(key);
      return true;
    });

    res.json({
      success: true,
      query,
      count: deduped.length,
      books: deduped.slice(0, 40),
      providers: {
        local: localResult.status === "fulfilled",
        openLibrary: openLibraryResult.status === "fulfilled",
        googleBooks: googleResult.status === "fulfilled",
      },
    });
  } catch (error) {
    console.error("Error in global search:", error);
    res.status(500).json({
      success: false,
      message: "Error searching books",
    });
  }
};

export const updateBook = async (req, res) => {
  try {
    const { bookId } = req.params;
    const updatedBook = await Book.findByIdAndUpdate(bookId, req.body, {
      new: true,
      runValidators: true,
    });

    if (!updatedBook) {
      return res.status(404).json({
        success: false,
        message: "Book not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Book updated successfully",
      book: updatedBook,
    });
  } catch (error) {
    console.error("Update Error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update book",
      error: error.message,
    });
  }
};

export const deleteBook = async (req, res) => {
  try {
    const { bookId } = req.params;
    const deletedBook = await Book.findByIdAndDelete(bookId);

    if (!deletedBook) {
      return res.status(404).json({
        success: false,
        message: "Book not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Book deleted successfully",
    });
  } catch (error) {
    console.error("Delete Error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete book",
      error: error.message,
    });
  }
};
// ===============================
// BOOK DISCOVERY
// ===============================

const getBookCategoriesForUser = (user) => {
  const books = [
    ...(user.wishlist || []),
    ...(user.currentlyBorrowedBooks || []),
    ...(user.previouslyBorrowedBooks || []),
  ]
    .map((item) => item?.book)
    .filter(Boolean);

  const counts = new Map();
  for (const book of books) {
    if (!book.category) continue;
    counts.set(book.category, (counts.get(book.category) || 0) + 1);
  }

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([category]) => category);
};

export const getBookDiscovery = asyncHandler(async (req, res) => {
  const [recent, available, trending] = await Promise.all([
    Book.find()
      .populate("library", "name location")
      .sort({ createdAt: -1 })
      .limit(10),

    Book.find({ availability: "available", quantity: { $gt: 0 } })
      .populate("library", "name location")
      .sort({ createdAt: -1 })
      .limit(10),

    Book.find()
      .populate("library", "name location")
      .sort({ "usersHistory.length": -1, createdAt: -1 })
      .limit(10),
  ]);

  res.status(200).json({
    success: true,
    recent,
    available,
    trending,
  });
});

export const getBooksFeed = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id)
    .populate("wishlist")
    .populate("currentlyBorrowedBooks.book")
    .populate("previouslyBorrowedBooks.book");

  const allBooks = await Book.find()
    .populate("library", "name location")
    .sort({ createdAt: -1 });

  const ownedIds = new Set([
    ...(user?.wishlist || []).map((book) => String(book?._id)),
    ...(user?.currentlyBorrowedBooks || []).map((item) => String(item?.book?._id)),
    ...(user?.previouslyBorrowedBooks || []).map((item) => String(item?.book?._id)),
  ]);

  const preferredCategories = getBookCategoriesForUser(user || {});

  const available = allBooks.filter(
    (book) => book.availability === "available" && book.quantity > 0
  );

  const trending = [...allBooks]
    .sort((a, b) => {
      const aBorrows = a.usersHistory?.length || 0;
      const bBorrows = b.usersHistory?.length || 0;
      if (bBorrows !== aBorrows) return bBorrows - aBorrows;
      return new Date(b.createdAt) - new Date(a.createdAt);
    })
    .slice(0, 10);

  const recommended = allBooks
    .filter((book) => !ownedIds.has(String(book._id)))
    .sort((a, b) => {
      const aMatch = preferredCategories.includes(a.category) ? 1 : 0;
      const bMatch = preferredCategories.includes(b.category) ? 1 : 0;
      if (bMatch !== aMatch) return bMatch - aMatch;
      return (b.rating || 0) - (a.rating || 0);
    })
    .slice(0, 10);

  const becauseYouLiked = preferredCategories.length
    ? allBooks
        .filter(
          (book) =>
            preferredCategories.includes(book.category) &&
            !ownedIds.has(String(book._id))
        )
        .sort((a, b) => (b.rating || 0) - (a.rating || 0))
        .slice(0, 10)
    : [];

  const mustRead = allBooks
    .filter((book) => book.isMustRead)
    .sort((a, b) => (b.rating || 0) - (a.rating || 0))
    .slice(0, 10);

  const fresh = [...allBooks].slice(0, 10);
  const hiddenGems = allBooks
    .filter(
      (book) =>
        !book.isMustRead &&
        (book.rating || 0) >= 4.3 &&
        (book.usersHistory?.length || 0) <= 1
    )
    .sort((a, b) => (b.rating || 0) - (a.rating || 0))
    .slice(0, 10);

  const availableNow = available.slice(0, 10);

  const pool = allBooks.filter((book) => !ownedIds.has(String(book._id)));
  const surpriseMe = pool.length
    ? pool[Math.floor(Math.random() * pool.length)]
    : null;

  res.status(200).json({
    success: true,
    recommended,
    trending,
    mustRead,
    becauseYouLiked,
    fresh,
    hiddenGems,
    availableNow,
    surpriseMe,
  });
});
