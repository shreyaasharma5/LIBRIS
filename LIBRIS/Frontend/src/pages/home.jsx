import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import axios from "axios";
import {
  Search,
  X,
  Heart,
  Library,
  MapPin,
  Phone,
  BookOpen,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  TrendingUp,
  Clock3,
  Gem,
  RefreshCw,
  Target,
  CheckCircle2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";

const API =
  import.meta.env.VITE_API_URL || "http://localhost:5001";

const FALLBACK_COVER =
  "https://placehold.co/240x340?text=LIBRIS";

/* -------------------------------------------------------------------------- */
/* BOOK CARD                                                                  */
/* -------------------------------------------------------------------------- */

function BookCard({
  book,
  onOpen,
  onWishlist,
  wishlisted,
  isWishlistLoading,
}) {
  const [image, setImage] = useState(
    book?.coverImageUrl || FALLBACK_COVER
  );

  return (
    <article className="group min-w-[190px] max-w-[210px] flex-1 overflow-hidden rounded-3xl border border-white/70 bg-white/80 p-3 shadow-sm backdrop-blur transition duration-300 hover:-translate-y-1 hover:shadow-xl">
      <button
        type="button"
        onClick={() => onOpen(book)}
        className="block w-full text-left"
      >
        <div className="relative overflow-hidden rounded-2xl bg-slate-100">
          <img
            src={image}
            alt={book?.title || "Book cover"}
            className="h-64 w-full object-cover transition duration-500 group-hover:scale-[1.03]"
            onError={() => setImage(FALLBACK_COVER)}
          />

          {book?.accessStatus &&
            book.accessStatus !== "unverified" && (
              <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-slate-950/80 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
                <ShieldCheck className="h-3 w-3" />

                {book.accessStatus === "full-read"
                  ? "Read now"
                  : book.accessStatus.replaceAll("-", " ")}
              </span>
            )}
        </div>

        <div className="px-1 pb-1 pt-3">
          <h3 className="line-clamp-2 min-h-[3rem] text-base font-bold text-slate-900">
            {book?.title || "Untitled"}
          </h3>

          <p className="mt-1 truncate text-sm text-slate-500">
            {book?.author || "Unknown author"}
          </p>
        </div>
      </button>

      <div className="flex items-center gap-2 px-1 pb-1 pt-2">
        <button
          type="button"
          onClick={() => onOpen(book)}
          className="flex-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white transition hover:bg-purple-700"
        >
          {book?.source === "gutenberg" ? "Read" : "View"}
        </button>

        <button
          type="button"
          onClick={() => onWishlist(book)}
          disabled={isWishlistLoading}
          aria-label={
            wishlisted
              ? "Remove from wishlist"
              : "Add to wishlist"
          }
          title={
            wishlisted
              ? "Remove from wishlist"
              : "Add to wishlist"
          }
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-all duration-200 hover:scale-105 disabled:cursor-not-allowed disabled:opacity-60 ${
            wishlisted
              ? "border-red-200 bg-red-50 text-red-500"
              : "border-pink-200 bg-white text-pink-500 hover:bg-pink-50"
          }`}
        >
          {isWishlistLoading ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
          ) : (
            <Heart
              className={`h-5 w-5 transition-all duration-200 ${
                wishlisted
                  ? "fill-red-500 text-red-500"
                  : "text-pink-500"
              }`}
            />
          )}
        </button>
      </div>
    </article>
  );
}

/* -------------------------------------------------------------------------- */
/* SECTION                                                                    */
/* -------------------------------------------------------------------------- */

function Section({
  title,
  subtitle,
  icon: Icon,
  books,
  onOpen,
  onWishlist,
  wishlistIds,
  wishlistLoadingId,
  reason,
  accent = "purple",
}) {
  if (!Array.isArray(books) || books.length === 0) {
    return null;
  }

  const accentClass =
    accent === "blue"
      ? "text-blue-600"
      : accent === "emerald"
      ? "text-emerald-600"
      : "text-purple-600";

  return (
    <section className="mb-12">
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <div
            className={`mb-1 flex items-center gap-2 text-sm font-bold uppercase tracking-[0.16em] ${accentClass}`}
          >
            <Icon className="h-4 w-4" />
            {title}
          </div>

          {subtitle && (
            <p className="text-sm text-slate-500">
              {subtitle}
            </p>
          )}
        </div>

        <span className="hidden text-xs font-semibold text-slate-400 sm:block">
          {books.length} picks
        </span>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-thin">
        {books.map((book, index) => (
          <BookCard
            key={
              book?._id ||
              `${book?.title}-${index}`
            }
            book={book}
            onOpen={onOpen}
            onWishlist={onWishlist}
            wishlisted={wishlistIds.has(
              String(book?._id)
            )}
            isWishlistLoading={
              wishlistLoadingId ===
              String(book?._id)
            }
          />
        ))}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* HOME                                                                       */
/* -------------------------------------------------------------------------- */

function Home() {
  const username =
    localStorage.getItem("username") ||
    "Reader";

  const token = localStorage.getItem("token");

  const navigate = useNavigate();

  const [feed, setFeed] = useState(null);
  const [profile, setProfile] = useState(null);
  const [libraries, setLibraries] = useState([]);

  const [loadingFeed, setLoadingFeed] =
    useState(true);

  const [feedError, setFeedError] =
    useState("");

  /* ------------------------------------------------------------------------ */
  /* SEARCH STATE                                                             */
  /* ------------------------------------------------------------------------ */

  const [isSearchOpen, setIsSearchOpen] =
    useState(false);

  const [searchQuery, setSearchQuery] =
    useState("");

  const [searchResults, setSearchResults] =
    useState([]);

  const [loading, setLoading] =
    useState(false);

  const [searchError, setSearchError] =
    useState("");

  const [hasSearched, setHasSearched] =
    useState(false);

  /* ------------------------------------------------------------------------ */
  /* WISHLIST STATE                                                           */
  /* ------------------------------------------------------------------------ */

  const [wishlistIds, setWishlistIds] =
    useState(new Set());

  const [
    wishlistLoadingId,
    setWishlistLoadingId,
  ] = useState(null);

  const [wishlistToast, setWishlistToast] =
    useState(null);

  const toastTimeoutRef = useRef(null);

  const searchRequestRef = useRef(0);

  const abortControllerRef =
    useRef(null);

  const authHeaders = useMemo(
    () =>
      token
        ? {
            Authorization: `Bearer ${token}`,
          }
        : {},
    [token]
  );

  /* ------------------------------------------------------------------------ */
  /* TOAST                                                                    */
  /* ------------------------------------------------------------------------ */

  const showWishlistToast = (
    message,
    type = "success"
  ) => {
    setWishlistToast({
      message,
      type,
    });

    if (toastTimeoutRef.current) {
      clearTimeout(
        toastTimeoutRef.current
      );
    }

    toastTimeoutRef.current =
      setTimeout(() => {
        setWishlistToast(null);
      }, 2800);
  };

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) {
        clearTimeout(
          toastTimeoutRef.current
        );
      }
    };
  }, []);

  /* ------------------------------------------------------------------------ */
  /* LOAD WISHLIST                                                            */
  /* ------------------------------------------------------------------------ */

  const loadWishlist = async () => {
    if (!token) {
      setWishlistIds(new Set());
      return;
    }

    try {
      const response = await axios.get(
        `${API}/api/wishlist`,
        {
          headers: authHeaders,
          timeout: 15000,
        }
      );

      const wishlist =
        response.data?.wishlist || [];

      const ids = new Set();

      wishlist.forEach((book) => {
        if (book?._id) {
          ids.add(String(book._id));
        }
      });

      setWishlistIds(ids);
    } catch (error) {
      console.error(
        "LIBRIS wishlist load failed:",
        error
      );
    }
  };

  /* ------------------------------------------------------------------------ */
  /* LOAD HOME                                                                */
  /* ------------------------------------------------------------------------ */

  const loadHome = async () => {
    if (!token) {
      navigate("/");
      return;
    }

    setLoadingFeed(true);
    setFeedError("");

    try {
      const [
        feedResponse,
        profileResponse,
        librariesResponse,
      ] = await Promise.all([
        axios.get(`${API}/api/books/feed`, {
          headers: authHeaders,
          timeout: 20000,
        }),

        axios.get(
          `${API}/api/auth/personalization`,
          {
            headers: authHeaders,
            timeout: 15000,
          }
        ),

        axios.get(`${API}/api/libraries`, {
          headers: authHeaders,
          timeout: 15000,
        }),
      ]);

      setFeed(feedResponse.data || {});

      setProfile(
        profileResponse.data
          ?.personalization || null
      );

      setLibraries(
        librariesResponse.data
          ?.libraries || []
      );
    } catch (error) {
      console.error(
        "LIBRIS home load failed:",
        error
      );

      setFeedError(
        error.response?.data?.message ||
          "Your personalized feed could not be loaded right now."
      );
    } finally {
      setLoadingFeed(false);
    }
  };

  useEffect(() => {
    loadHome();
    loadWishlist();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ------------------------------------------------------------------------ */
  /* WISHLIST TOGGLE                                                          */
  /* ------------------------------------------------------------------------ */

  const toggleWishlist = async (book) => {
    const currentToken =
      localStorage.getItem("token");

    if (!currentToken) {
      showWishlistToast(
        "Please log in to manage your wishlist.",
        "error"
      );

      return;
    }

    if (!book?._id) {
      showWishlistToast(
        "This resource cannot be saved right now.",
        "error"
      );

      return;
    }

    const bookId = String(book._id);

    const alreadyWishlisted =
      wishlistIds.has(bookId);

    setWishlistLoadingId(bookId);

    try {
      if (alreadyWishlisted) {
        await axios.delete(
          `${API}/api/wishlist/remove/${bookId}`,
          {
            headers: {
              Authorization: `Bearer ${currentToken}`,
            },
            timeout: 15000,
          }
        );

        setWishlistIds((previous) => {
          const next = new Set(previous);

          next.delete(bookId);

          return next;
        });

        showWishlistToast(
          `"${book.title || "Book"}" removed from your wishlist.`,
          "removed"
        );
      } else {
        await axios.post(
          `${API}/api/wishlist/add`,
          {
            bookId,
          },
          {
            headers: {
              Authorization: `Bearer ${currentToken}`,
            },
            timeout: 15000,
          }
        );

        setWishlistIds((previous) => {
          const next = new Set(previous);

          next.add(bookId);

          return next;
        });

        showWishlistToast(
          `"${book.title || "Book"}" added to your wishlist.`,
          "success"
        );
      }
    } catch (error) {
      console.error(
        "LIBRIS wishlist toggle failed:",
        error
      );

      showWishlistToast(
        error.response?.data?.message ||
          "Could not update your wishlist. Please try again.",
        "error"
      );
    } finally {
      setWishlistLoadingId(null);
    }
  };

  /* ------------------------------------------------------------------------ */
  /* OPEN BOOK                                                                */
  /* ------------------------------------------------------------------------ */

  const openBook = (book) => {
    if (!book) {
      return;
    }

    if (
      book.source === "gutenberg" &&
      book.sourceId
    ) {
      navigate(
        `/reader/gutenberg:${book.sourceId}`
      );

      return;
    }

    if (
      book.source === "local" &&
      book._id
    ) {
      navigate(`/book/${book._id}`);

      return;
    }

    if (book.readUrl) {
      window.open(
        book.readUrl,
        "_blank",
        "noopener,noreferrer"
      );
    }
  };

  /* ------------------------------------------------------------------------ */
  /* SEARCH                                                                    */
  /* ------------------------------------------------------------------------ */

  const searchBooks = async (query) => {
    const cleanQuery = query.trim();

    if (!cleanQuery) {
      searchRequestRef.current += 1;

      abortControllerRef.current?.abort();

      setSearchResults([]);
      setSearchError("");
      setLoading(false);
      setHasSearched(false);

      return;
    }

    const requestId =
      ++searchRequestRef.current;

    abortControllerRef.current?.abort();

    const controller =
      new AbortController();

    abortControllerRef.current =
      controller;

    setLoading(true);
    setSearchError("");

    setHasSearched(true);

    try {
      const response = await axios.get(
        `${API}/api/books/search/global`,
        {
          params: {
            query: cleanQuery,
          },
          headers: authHeaders,
          timeout: 20000,
          signal: controller.signal,
        }
      );

      if (
        controller.signal.aborted ||
        requestId !==
          searchRequestRef.current
      ) {
        return;
      }

      const data = response.data || {};

      if (
        data.availabilityStatus ===
          "unavailable" &&
        data.searchedTitle
      ) {
        setSearchResults([]);
        setIsSearchOpen(false);

        navigate("/book-unavailable", {
          state: {
            query: cleanQuery,
            searchedTitle:
              data.searchedTitle,
            recommendations:
              data.recommendations ||
              [],
          },
        });

        return;
      }

      const results = Array.isArray(
        data.books
      )
        ? data.books
        : [];

      setSearchResults(results);

      setSearchError(
        results.length
          ? ""
          : "No matching readable resources were found in the current LIBRIS catalogue."
      );
    } catch (error) {
      if (
        controller.signal.aborted ||
        error?.name ===
          "CanceledError" ||
        error?.name === "AbortError" ||
        error?.code === "ERR_CANCELED" ||
        requestId !==
          searchRequestRef.current
      ) {
        return;
      }

      console.error(
        "Book search failed:",
        error
      );

      setSearchResults([]);

      setSearchError(
        error.response?.data?.message ||
          "LIBRIS could not find a matching resource right now."
      );
    } finally {
      if (
        requestId ===
        searchRequestRef.current
      ) {
        setLoading(false);
      }
    }
  };

  /* ------------------------------------------------------------------------ */
  /* SEARCH INPUT                                                              */
  /* ------------------------------------------------------------------------ */

  const handleGlobalSearch = (event) => {
    const value = event.target.value;

    setSearchQuery(value);

    setHasSearched(false);

    if (!value.trim()) {
      searchRequestRef.current += 1;

      abortControllerRef.current?.abort();

      setSearchResults([]);
      setSearchError("");
      setLoading(false);
      setHasSearched(false);
    }
  };

  /* ------------------------------------------------------------------------ */
  /* SEARCH SUBMIT                                                             */
  /* ------------------------------------------------------------------------ */

  const handleSearchSubmit = (event) => {
    event.preventDefault();

    if (
      !searchQuery.trim() ||
      loading
    ) {
      return;
    }

    setHasSearched(true);

    searchBooks(searchQuery);
  };

  /* ------------------------------------------------------------------------ */
  /* AUTOCOMPLETE                                                              */
  /* ------------------------------------------------------------------------ */

  const suggestionPool = useMemo(() => {
    const suggestions = [
      "science",
      "science books",
      "science fiction",
      "scientific research",
      "science books for beginners",
      "books about artificial intelligence",
      "artificial intelligence",
      "artificial intelligence for beginners",
      "technology books",
      "psychology books",
      "history books",
      "philosophy books",
      "fiction books",
      "books for beginners",
      "popular books",
      "classic books",
      "books to learn something new",
      "books under 200 pages",
      "easy books to read",
      "educational books",
      "books for students",
      "self improvement books",
    ];

    const feedBooks = [
      ...(feed?.recommended || []),
      ...(feed?.becauseYouLiked || []),
      ...(feed?.availableNow || []),
      ...(feed?.hiddenGems || []),
      ...(feed?.fresh || []),
      ...(feed?.trending || []),
    ];

    feedBooks.forEach((book) => {
      if (book?.title) {
        suggestions.push(book.title);
      }

      if (book?.author) {
        suggestions.push(
          `books by ${book.author}`
        );
      }
    });

    return Array.from(
      new Set(
        suggestions
          .filter(Boolean)
          .map((item) =>
            item.trim()
          )
          .filter(Boolean)
      )
    );
  }, [feed]);

  const autocompleteSuggestions =
    useMemo(() => {
      const query =
        searchQuery
          .trim()
          .toLowerCase();

      if (!query || hasSearched) {
        return [];
      }

      const matches =
        suggestionPool
          .filter((suggestion) => {
            const normalized =
              suggestion.toLowerCase();

            return (
              normalized.startsWith(
                query
              ) ||
              normalized.includes(
                ` ${query}`
              ) ||
              normalized.includes(
                query
              )
            );
          })
          .sort((a, b) => {
            const aLower =
              a.toLowerCase();

            const bLower =
              b.toLowerCase();

            const aStarts =
              aLower.startsWith(
                query
              );

            const bStarts =
              bLower.startsWith(
                query
              );

            if (
              aStarts &&
              !bStarts
            ) {
              return -1;
            }

            if (
              !aStarts &&
              bStarts
            ) {
              return 1;
            }

            return (
              a.length - b.length
            );
          });

      return matches.slice(0, 6);
    }, [
      searchQuery,
      suggestionPool,
      hasSearched,
    ]);

  /* ------------------------------------------------------------------------ */
  /* FINAL AUTOCOMPLETE SELECTION                                             */
  /* ------------------------------------------------------------------------ */

  const selectSuggestion = (
    suggestion
  ) => {
    /*
     * Selecting a suggestion is now a
     * complete search action.
     *
     * Example:
     *
     * sci
     *   ↓
     * scientific research
     *   ↓ click
     * SEARCH IMMEDIATELY
     *
     * No second click on the Search button.
     */

    setSearchQuery(suggestion);

    setSearchResults([]);
    setSearchError("");

    /*
     * Search directly using the selected
     * suggestion instead of waiting for the
     * user to press Search.
     */
    searchBooks(suggestion);
  };

  /* ------------------------------------------------------------------------ */
  /* SEARCH MODAL                                                             */
  /* ------------------------------------------------------------------------ */

  const openSearch = () => {
    setIsSearchOpen(true);
    setSearchQuery("");
    setSearchResults([]);
    setSearchError("");
    setHasSearched(false);
  };

  const closeSearch = () => {
    setIsSearchOpen(false);
    setSearchQuery("");
    setSearchResults([]);
    setSearchError("");
    setHasSearched(false);

    searchRequestRef.current += 1;

    abortControllerRef.current?.abort();
  };

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  /* ------------------------------------------------------------------------ */
  /* PERSONALIZATION                                                          */
  /* ------------------------------------------------------------------------ */

  const firstInterest =
    profile?.interests?.[0] ||
    profile?.preferredTopics?.[0] ||
    "your interests";

  const firstGoal =
    profile?.learningGoals?.[0] ||
    "your reading goals";

  /* ------------------------------------------------------------------------ */
  /* ALL BOOKS FOR WISHLIST STATE                                            */
  /* ------------------------------------------------------------------------ */

  const wishlistBooks = useMemo(() => {
    return [
      ...(feed?.recommended || []),
      ...(feed?.becauseYouLiked || []),
      ...(feed?.availableNow || []),
      ...(feed?.hiddenGems || []),
      ...(feed?.fresh || []),
      ...(feed?.trending || []),
    ];
  }, [feed]);

  void wishlistBooks;

  /* ------------------------------------------------------------------------ */
  /* RENDER                                                                   */
  /* ------------------------------------------------------------------------ */

  return (
    <div className="min-h-screen bg-[#f6f7fb] text-slate-900">
      <Navbar username={username} />

      {/* ================================================================== */}
      {/* WISHLIST TOAST                                                     */}
      {/* ================================================================== */}

      {wishlistToast && (
        <div className="pointer-events-none fixed right-5 top-24 z-[100]">
          <div
            className={`pointer-events-auto flex min-w-[300px] max-w-[420px] items-center gap-3 rounded-2xl border px-4 py-3.5 shadow-2xl backdrop-blur-xl transition-all ${
              wishlistToast.type ===
              "error"
                ? "border-red-200 bg-white text-red-700"
                : wishlistToast.type ===
                  "removed"
                ? "border-slate-200 bg-white text-slate-700"
                : "border-emerald-200 bg-white text-emerald-700"
            }`}
          >
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                wishlistToast.type ===
                "error"
                  ? "bg-red-50"
                  : wishlistToast.type ===
                    "removed"
                  ? "bg-slate-100"
                  : "bg-emerald-50"
              }`}
            >
              {wishlistToast.type ===
              "error" ? (
                <X className="h-5 w-5" />
              ) : wishlistToast.type ===
                "removed" ? (
                <Heart className="h-5 w-5" />
              ) : (
                <CheckCircle2 className="h-5 w-5" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold">
                {wishlistToast.type ===
                "error"
                  ? "Wishlist update failed"
                  : wishlistToast.type ===
                    "removed"
                  ? "Removed from wishlist"
                  : "Added to wishlist"}
              </p>

              <p className="mt-0.5 text-xs leading-5 text-slate-500">
                {wishlistToast.message}
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                setWishlistToast(null)
              }
              className="rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* ================================================================= */}
        {/* HERO                                                              */}
        {/* ================================================================= */}

        <section className="relative mb-10 overflow-hidden rounded-[2rem] bg-slate-950 px-6 py-10 text-white shadow-2xl sm:px-10">
          <div className="absolute -right-24 -top-28 h-80 w-80 rounded-full bg-purple-600/30 blur-3xl" />

          <div className="absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-blue-600/20 blur-3xl" />

          <div className="relative flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1.5 text-xs font-semibold text-purple-200">
                <Sparkles className="h-3.5 w-3.5" />
                Your LIBRIS space
              </div>

              <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
                Good to see you,{" "}
                {username}.
              </h1>

              <p className="mt-4 max-w-2xl text-base leading-7 text-slate-300 sm:text-lg">
                Your recommendations are
                shaped around{" "}
                <span className="font-semibold text-white">
                  {firstInterest}
                </span>{" "}
                and your goal to{" "}
                <span className="font-semibold text-white">
                  {firstGoal.toLowerCase()}
                </span>
                .
              </p>

              <button
                onClick={openSearch}
                className="mt-7 inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 font-bold text-slate-950 transition hover:-translate-y-0.5 hover:shadow-xl"
              >
                <Search className="h-5 w-5" />
                Ask LIBRIS to find something
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:w-[390px]">
              <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-4">
                <p className="text-2xl font-bold">
                  {feed?.meta?.totalBooks ??
                    "—"}
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  Catalogue resources
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-4">
                <p className="text-2xl font-bold">
                  {feed?.meta?.availableBooks ??
                    "—"}
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  Available now
                </p>
              </div>

              <div className="col-span-2 rounded-2xl border border-white/10 bg-white/[0.07] p-4 sm:col-span-1">
                <p className="text-2xl font-bold">
                  {feed?.meta?.catalogHealth
                    ?.categories ?? "—"}
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  Topics/categories
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* FEED                                                              */}
        {/* ================================================================= */}

        {loadingFeed ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white py-20 shadow-sm">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-purple-500 border-t-transparent" />

            <p className="mt-4 font-semibold text-slate-700">
              Building your LIBRIS feed...
            </p>

            <p className="mt-1 text-sm text-slate-400">
              Ranking resources around your profile.
            </p>
          </div>
        ) : feedError ? (
          <div className="rounded-3xl border border-red-100 bg-white p-8 text-center shadow-sm">
            <p className="font-semibold text-red-600">
              {feedError}
            </p>

            <button
              onClick={loadHome}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white"
            >
              <RefreshCw className="h-4 w-4" />
              Try again
            </button>
          </div>
        ) : (
          <>
            <Section
              title="For You"
              subtitle="Resources ranked around your interests, goals and reading profile."
              icon={Sparkles}
              books={feed?.recommended}
              onOpen={openBook}
              onWishlist={toggleWishlist}
              wishlistIds={wishlistIds}
              wishlistLoadingId={
                wishlistLoadingId
              }
              reason={() =>
                `Matches your interest in ${firstInterest}`}
            />

            <Section
              title="Because You Like This"
              subtitle="A second discovery rail based on your reading signals."
              icon={Heart}
              books={feed?.becauseYouLiked}
              onOpen={openBook}
              onWishlist={toggleWishlist}
              wishlistIds={wishlistIds}
              wishlistLoadingId={
                wishlistLoadingId
              }
              reason={() =>
                "Picked around what you've been exploring"}
              accent="blue"
            />

            <Section
              title="Available Now"
              subtitle="Resources with verified or usable access signals."
              icon={ShieldCheck}
              books={feed?.availableNow}
              onOpen={openBook}
              onWishlist={toggleWishlist}
              wishlistIds={wishlistIds}
              wishlistLoadingId={
                wishlistLoadingId
              }
              reason={() =>
                "Verified access is available"}
              accent="emerald"
            />

            <Section
              title="Hidden Gems"
              subtitle="Highly rated resources that deserve a closer look."
              icon={Gem}
              books={feed?.hiddenGems}
              onOpen={openBook}
              onWishlist={toggleWishlist}
              wishlistIds={wishlistIds}
              wishlistLoadingId={
                wishlistLoadingId
              }
            />

            <Section
              title="Fresh Arrivals"
              subtitle="Newer additions to the catalogue."
              icon={Clock3}
              books={feed?.fresh}
              onOpen={openBook}
              onWishlist={toggleWishlist}
              wishlistIds={wishlistIds}
              wishlistLoadingId={
                wishlistLoadingId
              }
            />

            <Section
              title="Trending"
              subtitle="Popular resources across the current catalogue."
              icon={TrendingUp}
              books={feed?.trending}
              onOpen={openBook}
              onWishlist={toggleWishlist}
              wishlistIds={wishlistIds}
              wishlistLoadingId={
                wishlistLoadingId
              }
            />

            {feed?.surpriseMe && (
              <section className="mb-12 overflow-hidden rounded-[2rem] bg-gradient-to-r from-purple-700 to-blue-700 p-7 text-white shadow-xl sm:p-9">
                <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-bold uppercase tracking-[0.16em] text-white/70">
                      Not sure what to pick?
                    </p>

                    <h2 className="mt-2 text-3xl font-bold">
                      Try something unexpected.
                    </h2>

                    <p className="mt-2 max-w-xl text-sm leading-6 text-white/80">
                      LIBRIS selected a surprise from the remaining catalogue instead of showing you another standard list.
                    </p>
                  </div>

                  <button
                    onClick={() =>
                      openBook(
                        feed.surpriseMe
                      )
                    }
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 font-bold text-slate-900 transition hover:-translate-y-0.5"
                  >
                    Explore{" "}
                    {feed.surpriseMe.title?.slice(
                      0,
                      28
                    )}

                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </section>
            )}

            {/* PROFILE SIGNALS */}

            <section className="mb-12 rounded-[2rem] border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-[0.16em] text-purple-600">
                    <Target className="h-4 w-4" />
                    Your profile signals
                  </div>

                  <h2 className="mt-2 text-2xl font-bold">
                    LIBRIS is learning your starting point.
                  </h2>

                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    These signals are used to make future discovery more relevant. You can update them from your profile.
                  </p>
                </div>

                <button
                  onClick={() =>
                    navigate("/profile")
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  Edit profile
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-6 flex flex-wrap gap-2">
                {(profile?.interests ||
                  [])
                  .slice(0, 10)
                  .map((item) => (
                    <span
                      key={`interest-${item}`}
                      className="rounded-full bg-purple-50 px-3 py-1.5 text-xs font-semibold text-purple-700"
                    >
                      {item}
                    </span>
                  ))}

                {(profile?.learningGoals ||
                  [])
                  .slice(0, 5)
                  .map((item) => (
                    <span
                      key={`goal-${item}`}
                      className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700"
                    >
                      Goal: {item}
                    </span>
                  ))}

                {profile?.skillLevel &&
                  profile.skillLevel !==
                    "not-specified" && (
                    <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold capitalize text-emerald-700">
                      Level:{" "}
                      {profile.skillLevel}
                    </span>
                  )}
              </div>
            </section>

            {/* LIBRARIES */}

            {libraries.length > 0 && (
              <section className="pb-8">
                <div className="mb-5">
                  <p className="text-sm font-bold uppercase tracking-[0.16em] text-slate-400">
                    Physical libraries
                  </p>

                  <h2 className="mt-1 text-2xl font-bold">
                    Library access
                  </h2>
                </div>

                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {libraries.map(
                    (library) => (
                      <button
                        key={library._id}
                        onClick={() =>
                          navigate(
                            `/library/${library._id}`
                          )
                        }
                        className="group rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                      >
                        <div className="flex items-center gap-3">
                          <div className="rounded-xl bg-purple-50 p-3 text-purple-600">
                            <Library className="h-6 w-6" />
                          </div>

                          <h3 className="font-bold text-slate-900 group-hover:text-purple-700">
                            {library.name}
                          </h3>
                        </div>

                        <p className="mt-4 flex items-center gap-2 text-sm text-slate-500">
                          <MapPin className="h-4 w-4" />
                          {library.location}
                        </p>

                        <p className="mt-2 flex items-center gap-2 text-sm text-slate-500">
                          <Phone className="h-4 w-4" />
                          {library.contactNumber}
                        </p>
                      </button>
                    )
                  )}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      {/* ================================================================== */}
      {/* ASK LIBRIS SEARCH MODAL                                            */}
      {/* ================================================================== */}

      {isSearchOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xl">
          <div className="relative w-full max-w-5xl overflow-hidden rounded-[2rem] bg-white shadow-2xl">
            <button
              onClick={closeSearch}
              className="absolute right-5 top-5 z-30 rounded-full bg-white/15 p-2 text-white transition hover:bg-white/25"
              aria-label="Close search"
            >
              <X className="h-6 w-6" />
            </button>

            <div className="bg-gradient-to-r from-purple-700 to-blue-700 p-7 sm:p-8">
              <p className="mb-3 text-sm font-semibold text-white/75">
                LIBRIS Smart Discovery
              </p>

              <div className="relative">
                <form
                  onSubmit={
                    handleSearchSubmit
                  }
                  className="relative z-20 flex items-center gap-3 rounded-2xl bg-white px-5 py-3.5 shadow-xl"
                >
                  <Search className="h-6 w-6 shrink-0 text-slate-400" />

                  <input
                    autoFocus
                    type="text"
                    value={searchQuery}
                    onChange={
                      handleGlobalSearch
                    }
                    placeholder="Try: beginner psychology books under 200 pages"
                    className="min-w-0 flex-1 bg-transparent py-1 text-base text-slate-800 outline-none placeholder-slate-400 sm:text-lg"
                  />

                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setSearchResults([]);
                        setSearchError("");
                        setHasSearched(false);

                        searchRequestRef.current +=
                          1;

                        abortControllerRef.current?.abort();

                        setLoading(false);
                      }}
                      className="shrink-0 rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                      aria-label="Clear search"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  )}

                  <button
                    type="submit"
                    disabled={
                      !searchQuery.trim() ||
                      loading
                    }
                    className="shrink-0 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {loading
                      ? "Searching..."
                      : "Search"}
                  </button>
                </form>

                {/* AUTOCOMPLETE */}

                {autocompleteSuggestions.length >
                  0 &&
                  !loading &&
                  !hasSearched && (
                    <div className="absolute left-0 right-0 top-full z-10 overflow-hidden rounded-b-2xl border border-slate-200 bg-white pt-3 shadow-2xl">
                      <div className="px-5 pb-2 pt-1">
                        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
                          Suggestions
                        </p>
                      </div>

                      <div className="pb-2">
                        {autocompleteSuggestions.map(
                          (
                            suggestion,
                            index
                          ) => (
                            <button
                              key={`${suggestion}-${index}`}
                              type="button"
                              onClick={() =>
                                selectSuggestion(
                                  suggestion
                                )
                              }
                              className="group flex w-full items-center gap-3 px-5 py-3 text-left transition hover:bg-purple-50"
                            >
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-400 transition group-hover:bg-purple-100 group-hover:text-purple-600">
                                <Search className="h-4 w-4" />
                              </div>

                              <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-700 group-hover:text-slate-950">
                                {suggestion}
                              </span>

                              <ArrowRight className="h-4 w-4 shrink-0 text-slate-300 opacity-0 transition group-hover:translate-x-0.5 group-hover:text-purple-500 group-hover:opacity-100" />
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  )}
              </div>

              <div className="mt-3 flex items-center gap-2 text-xs text-white/80">
                <ShieldCheck className="h-4 w-4" />

                Search results are checked against LIBRIS access rules.
              </div>
            </div>

            {/* RESULTS */}

            <div className="max-h-[65vh] overflow-y-auto p-6">
              {loading ? (
                <div className="py-16 text-center">
                  <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-purple-500 border-t-transparent" />

                  <p className="mt-4 text-slate-500">
                    Understanding your request and searching LIBRIS...
                  </p>
                </div>
              ) : searchError ? (
                <div className="py-16 text-center">
                  <BookOpen className="mx-auto h-12 w-12 text-slate-300" />

                  <p className="mt-4 font-semibold text-slate-700">
                    {searchError}
                  </p>
                </div>
              ) : !searchQuery.trim() ? (
                <div className="py-16 text-center">
                  <Sparkles className="mx-auto h-12 w-12 text-purple-300" />

                  <h3 className="mt-4 text-xl font-bold text-slate-800">
                    Search like you speak
                  </h3>

                  <p className="mt-2 text-slate-500">
                    Describe a topic, level, mood, purpose or constraint.
                  </p>
                </div>
              ) : searchResults.length ===
                0 ? (
                <div className="py-16 text-center">
                  <Search className="mx-auto h-10 w-10 text-slate-200" />

                  <p className="mt-4 font-semibold text-slate-600">
                    Ready when you are.
                  </p>

                  <p className="mt-1 text-sm text-slate-400">
                    Press Enter or click Search to search LIBRIS.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {searchResults.map(
                    (book, index) => (
                      <div
                        key={
                          book._id ||
                          `${book.title}-${index}`
                        }
                        className="flex flex-col gap-4 rounded-2xl border border-slate-100 p-4 transition hover:border-purple-200 hover:bg-purple-50/40 sm:flex-row"
                      >
                        <img
                          src={
                            book.coverImageUrl ||
                            FALLBACK_COVER
                          }
                          alt={
                            book.title ||
                            "Book cover"
                          }
                          className="h-36 w-24 shrink-0 rounded-xl object-cover shadow"
                          onError={(event) => {
                            event.currentTarget.src =
                              FALLBACK_COVER;
                          }}
                        />

                        <div className="min-w-0 flex-1">
                          <div className="mb-2 flex flex-wrap gap-2">
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                              <ShieldCheck className="h-3.5 w-3.5" />
                              Verified readable
                            </span>

                            {book.provider && (
                              <span className="rounded-full bg-purple-50 px-2.5 py-1 text-xs font-bold text-purple-700">
                                {book.provider}
                              </span>
                            )}
                          </div>

                          <h3 className="text-xl font-bold text-slate-900">
                            {book.title ||
                              "Untitled"}
                          </h3>

                          <p className="mt-1 text-sm text-slate-500">
                            {book.author ||
                              "Unknown author"}
                          </p>

                          <button
                            onClick={() =>
                              openBook(book)
                            }
                            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-purple-700"
                          >
                            <BookOpen className="h-4 w-4" />
                            Read resource
                          </button>
                        </div>
                      </div>
                    )
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Home;