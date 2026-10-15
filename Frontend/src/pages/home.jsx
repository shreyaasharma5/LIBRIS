import LibrisLogo from "../components/LibrisLogo";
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
  Home as HomeIcon,
  Compass,
  LibraryBig,
  Route,
  GraduationCap,
  UserRound,
  LogOut,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import BookCover from "../components/BookCover";

const API =
  import.meta.env.VITE_API_URL || "http://localhost:5001";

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
  return (
    <article className="libris-book-card group min-w-0 overflow-hidden rounded-2xl border bg-white p-3 transition duration-300 hover:-translate-y-1">
      <button
        type="button"
        onClick={() => onOpen(book)}
        className="block w-full text-left"
      >
        <div className="libris-cover-frame relative overflow-hidden rounded-xl bg-[#eee7dc]">
          <BookCover
            coverUrl={book?.coverImageUrl}
            isbn={book?.isbn}
            source={book?.source}
            externalId={book?.externalId}
            title={book?.title}
            author={book?.author}
            className="libris-book-cover h-56 w-full rounded-xl transition duration-500 group-hover:scale-[1.035]"
          />

          {book?.accessStatus &&
            book.accessStatus !== "unverified" && (
              <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-[#173d35]/95 px-2.5 py-1 text-[10px] font-bold capitalize text-white backdrop-blur">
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

          <p className="mt-1 truncate text-xs text-[#81766a]">
            {book?.author || "Unknown author"}
          </p>
        </div>
      </button>

      <div className="flex items-center gap-2 px-1 pb-1 pt-2">
        <button
          type="button"
          onClick={() => onOpen(book)}
          className="libris-book-action flex-1 rounded-xl px-3 py-2.5 text-xs font-bold text-white transition"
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
          className={`libris-wishlist-button flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-all duration-200 hover:scale-105 disabled:cursor-not-allowed disabled:opacity-60 ${
            wishlisted
              ? "border-[#f0c8bc] bg-[#fff3ef] text-[#b95135]"
              : "border-[#e6ddd1] bg-white text-[#8c7867] hover:bg-[#f8f3eb]"
          }`}
        >
          {isWishlistLoading ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
          ) : (
            <Heart
              className={`h-5 w-5 transition-all duration-200 ${
                wishlisted
                  ? "fill-[#b95135] text-[#b95135]"
                  : "text-[#8c7867]"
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

  const accentClass = "text-[#b95135]";

  return (
    <section className="libris-feed-section mb-12">
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <div
            className={`mb-2 flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.19em] ${accentClass}`}
          >
            <Icon className="h-4 w-4" />
            {title}
          </div>

          {subtitle && (
            <p className="max-w-2xl text-sm leading-6 text-[#81766a]">
              {subtitle}
            </p>
          )}
        </div>

        <span className="hidden rounded-full border border-[#e6ddd1] bg-white px-3 py-1.5 text-[11px] font-bold text-[#81766a] sm:block">
          {books.length} picks
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-6">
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

    const destination =
      book.readUrl ||
      book.previewUrl ||
      book.infoUrl;

    if (destination) {
      window.open(destination, "_blank", "noopener,noreferrer");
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

  const dashboardNav = [
    { label: "Home", to: "/home", icon: HomeIcon },
    { label: "Explore", to: "/explore", icon: Compass },
    { label: "My Library", to: "/my-library", icon: LibraryBig },
    { label: "Learning Paths", to: "/learning-paths", icon: GraduationCap },
    { label: "Journey", to: "/journey", icon: Route },
  ];

  const handleLogout = () => {
    localStorage.clear();
    navigate("/");
  };

  return (
    <div className="libris-home-shell">
      <aside className="libris-dashboard-sidebar">
        <button type="button" onClick={() => navigate("/home")} className="libris-dashboard-brand" aria-label="LIBRIS home">
          <LibrisLogo />
        </button>
        <p className="libris-sidebar-label">YOUR SPACE</p>
        <nav className="libris-sidebar-nav" aria-label="Main navigation">
          {dashboardNav.map(({ label, to, icon: Icon }) => {
            const active = window.location.pathname === to;
            return (
              <button key={to} type="button" onClick={() => navigate(to)} className={`libris-sidebar-link ${active ? "is-active" : ""}`}>
                <Icon size={18} strokeWidth={1.8} />
                <span>{label}</span>
                {active && <span className="libris-sidebar-active-dot" />}
              </button>
            );
          })}
        </nav>
        <div className="libris-sidebar-bottom">
          <div className="libris-sidebar-ai-card">
            <span className="libris-ai-orb"><Sparkles size={18} /></span>
            <p className="libris-sidebar-ai-title">A world of ideas awaits</p>
            <p className="libris-sidebar-ai-copy">Tell LIBRIS what you want to learn, explore or feel.</p>
            <button type="button" onClick={openSearch}>Ask LIBRIS <ArrowRight size={14} /></button>
          </div>
          <button type="button" className="libris-sidebar-profile" onClick={() => navigate("/profile")}>
            <span className="libris-sidebar-avatar"><UserRound size={17} /></span>
            <span className="libris-sidebar-profile-copy"><strong>{username}</strong><small>Reader profile</small></span>
            <ArrowRight size={15} />
          </button>
        </div>
      </aside>

      <div className="libris-home-main">
        <header className="libris-dashboard-topbar">
          <div className="libris-topbar-context"><span className="libris-status-pulse" /> YOUR PERSONAL LIBRARY</div>
          <div className="libris-topbar-actions">
            <button type="button" className="libris-topbar-search" onClick={openSearch}><Search size={16} /><span>Search books, topics, authors...</span><kbd>⌘ K</kbd></button>
            <button type="button" className="libris-topbar-icon" onClick={() => navigate("/profile")} aria-label="Open profile"><UserRound size={18} /></button>
            <button type="button" className="libris-topbar-logout" onClick={handleLogout}><LogOut size={15} /><span>Log out</span></button>
          </div>
        </header>

      <div className="libris-home min-h-screen text-[#332820]">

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

      <main className="libris-dashboard-content mx-auto w-full max-w-[1480px] px-4 pb-14 pt-6 sm:px-6 sm:pt-7 xl:px-9">
        {/* Dashboard welcome */}
        <section className="libris-dashboard-welcome mb-7">
          <div className="libris-welcome-copy">
            <p className="libris-dashboard-eyebrow"><Sparkles size={14} /> YOUR READING SPACE</p>
            <h1>Good to see you, <span>{username.split(" ")[0]}</span> <span className="libris-wave">✦</span></h1>
            <p>Find a new perspective, build a skill, or pick up where you left off.</p>
            <button type="button" onClick={openSearch} className="libris-welcome-search"><Search size={18} /><span>What would you like to discover today?</span><span className="libris-welcome-search-action">Explore <ArrowRight size={15} /></span></button>
            <div className="libris-welcome-prompts">
              {['Beginner AI & machine learning', 'A book for a quiet evening', 'Learn something in 20 minutes'].map((prompt) => (
                <button key={prompt} type="button" onClick={() => { setSearchQuery(prompt); setIsSearchOpen(true); setSearchResults([]); setSearchError(""); setHasSearched(false); }}>{prompt}<ArrowRight size={12} /></button>
              ))}
            </div>
          </div>
          <div className="libris-welcome-art" aria-hidden="true">
            <div className="libris-art-moon" />
            <div className="libris-art-glow" />
            <div className="libris-art-book libris-art-book-back" />
            <div className="libris-art-book libris-art-book-front"><BookOpen size={36} /><span>OPEN A NEW CHAPTER</span></div>
            <div className="libris-art-star star-one">✦</div><div className="libris-art-star star-two">✧</div><div className="libris-art-star star-three">✦</div>
          </div>
        </section>

        <section className="libris-dashboard-summary mb-9">
          <div className="libris-summary-heading"><div><p className="libris-dashboard-eyebrow">YOUR PERSONAL SIGNALS</p><h2>A little more you, in every recommendation.</h2></div><button type="button" onClick={() => navigate('/profile')}>Edit preferences <ArrowRight size={14} /></button></div>
          <div className="libris-summary-chips">
            <span><Sparkles size={14} /> Interest <strong>{firstInterest}</strong></span>
            <span><Target size={14} /> Goal <strong>{firstGoal}</strong></span>
            {profile?.skillLevel && profile.skillLevel !== 'not-specified' && <span><BookOpen size={14} /> Level <strong className="capitalize">{profile.skillLevel}</strong></span>}
          </div>
        </section>

        {/* ================================================================= */}
        {/* FEED                                                              */}
        {/* ================================================================= */}

        {loadingFeed ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-[#e6ddd1] bg-white py-20 shadow-sm">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-[#b95135] border-t-transparent" />

            <p className="mt-4 font-semibold text-slate-700">
              Building your LIBRIS feed...
            </p>

            <p className="mt-1 text-sm text-slate-400">
              Ranking resources around your profile.
            </p>
          </div>
        ) : feedError ? (
          <div className="rounded-3xl border border-[#f0d6cf] bg-white p-8 text-center shadow-sm">
            <p className="font-semibold text-[#b95135]">
              {feedError}
            </p>

            <button
              onClick={loadHome}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#173d35] px-4 py-2 text-sm font-bold text-white"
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
              <section className="libris-surprise mb-12 overflow-hidden rounded-[24px] border p-7 text-[#332820] sm:p-9">
                <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.19em] text-[#b95135]">
                      Not sure what to pick?
                    </p>

                    <h2 className="mt-2 font-display text-3xl font-semibold">
                      Try something unexpected.
                    </h2>

                    <p className="mt-2 max-w-xl text-sm leading-6 text-[#6f6258]">
                      LIBRIS selected a surprise from the remaining catalogue instead of showing you another standard list.
                    </p>
                  </div>

                  <button
                    onClick={() =>
                      openBook(
                        feed.surpriseMe
                      )
                    }
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#173d35] px-5 py-3 font-bold text-white transition hover:-translate-y-0.5 hover:bg-[#245448]"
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

            <section className="libris-profile-panel mb-12 rounded-[24px] border bg-white p-6 sm:p-8">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.19em] text-[#b95135]">
                    <Target className="h-4 w-4" />
                    Your profile signals
                  </div>

                  <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight">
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
                      className="rounded-full bg-[#f5e8df] px-3 py-1.5 text-xs font-semibold text-[#98452f]"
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
                      className="rounded-full bg-[#e7eee8] px-3 py-1.5 text-xs font-semibold text-[#245448]"
                    >
                      Goal: {item}
                    </span>
                  ))}

                {profile?.skillLevel &&
                  profile.skillLevel !==
                    "not-specified" && (
                    <span className="rounded-full bg-[#f4eedc] px-3 py-1.5 text-xs font-semibold capitalize text-[#80622d]">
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
                        className="libris-library-card group rounded-2xl border bg-white p-5 text-left transition hover:-translate-y-1"
                      >
                        <div className="flex items-center gap-3">
                          <div className="rounded-xl bg-[#e7eee8] p-3 text-[#173d35]">
                            <Library className="h-6 w-6" />
                          </div>

                          <h3 className="font-bold text-slate-900 group-hover:text-[#b95135]">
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#17231f]/70 p-4 backdrop-blur-xl">
          <div className="relative w-full max-w-5xl overflow-hidden rounded-[2rem] bg-white shadow-2xl">
            <button
              onClick={closeSearch}
              className="absolute right-5 top-5 z-30 rounded-full border border-[#d8c6b2] bg-white/80 p-2 text-[#5d4333] transition hover:bg-white"
              aria-label="Close search"
            >
              <X className="h-6 w-6" />
            </button>

            <div className="border-b border-[#e4d4c1] bg-[#f8f1e6] p-7 text-[#33241b] sm:p-8">
              <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-[#963c27]">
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
                    className="shrink-0 rounded-xl bg-[#173d35] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#245448] disabled:cursor-not-allowed disabled:opacity-40"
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
                              className="group flex w-full items-center gap-3 px-5 py-3 text-left transition hover:bg-[#f8f1e8]"
                            >
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-400 transition group-hover:bg-[#e7eee8] group-hover:text-[#173d35]">
                                <Search className="h-4 w-4" />
                              </div>

                              <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-700 group-hover:text-slate-950">
                                {suggestion}
                              </span>

                              <ArrowRight className="h-4 w-4 shrink-0 text-slate-300 opacity-0 transition group-hover:translate-x-0.5 group-hover:text-[#b95135] group-hover:opacity-100" />
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  )}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#766b5e]">
                <ShieldCheck className="h-4 w-4 text-[#173d35]" />
                <span>Relevant books from LIBRIS, Google Books and Open Library.</span>
                <span className="font-semibold text-[#98452f]">Metadata does not guarantee full-text access.</span>
              </div>
            </div>

            {/* RESULTS */}

            <div className="max-h-[65vh] overflow-y-auto p-6">
              {loading ? (
                <div className="py-16 text-center">
                  <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#b95135] border-t-transparent" />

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
                  <Sparkles className="mx-auto h-12 w-12 text-[#c9a28e]" />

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
                        className="flex flex-col gap-4 rounded-2xl border border-[#e7ded1] bg-white p-4 transition hover:border-[#b7c9bd] hover:bg-[#fbfaf6] sm:flex-row"
                      >
                        <BookCover
                          coverUrl={book.coverImageUrl}
                          isbn={book.isbn}
                          source={book.source}
                          externalId={book.externalId}
                          title={book.title}
                          author={book.author}
                          className="h-36 w-24 shrink-0 rounded-xl shadow"
                        />

                        <div className="min-w-0 flex-1">
                          <div className="mb-2 flex flex-wrap gap-2">
                            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                              book.accessStatus === "full-read" || book.availability === "online"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-[#f3e8d8] text-[#7b4a32]"
                            }`}>
                              <ShieldCheck className="h-3.5 w-3.5" />
                              {book.accessStatus === "full-read" || book.availability === "online"
                                ? "Online access reported"
                                : book.accessStatus === "preview" || book.availability === "preview"
                                  ? "Preview available"
                                  : "Details and access options"}
                            </span>

                            {(book.provider || book.source) && (
                              <span className="rounded-full bg-[#f1eee6] px-2.5 py-1 text-xs font-bold text-[#5c665d]">
                                {book.provider || (book.source === "gutenberg" ? "Project Gutenberg" : book.source === "local" ? "LIBRIS Catalogue" : book.source === "google-books" ? "Google Books" : book.source === "open-library" ? "Open Library" : "Book source")}
                              </span>
                            )}
                            {book.yearOfPublication && (
                              <span className="rounded-full bg-[#f1eee6] px-2.5 py-1 text-xs font-medium text-[#766b5e]">
                                {String(book.yearOfPublication).slice(0, 4)}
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

                          {book.description && (
                            <p className="mt-2 line-clamp-2 max-w-3xl text-sm leading-6 text-[#766b5e]">
                              {book.description.replace(/<[^>]*>/g, " ").slice(0, 280)}
                            </p>
                          )}
                          <div className="mt-4 flex flex-wrap items-center gap-3">
                            <button
                              onClick={() => openBook(book)}
                              className="inline-flex items-center gap-2 rounded-xl bg-[#3f3027] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#173d35]"
                            >
                              <BookOpen className="h-4 w-4" />
                              {book.readUrl ? "Read online" : book.previewUrl ? "Open preview" : "View source & details"}
                            </button>
                            {!book.readUrl && !book.previewUrl && (
                              <span className="text-xs text-[#766b5e]">Reading access not verified</span>
                            )}
                          </div>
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
      </div>
    </div>
  );
}

export default Home;