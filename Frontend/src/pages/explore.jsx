import LibrisLogo from "../components/LibrisLogo";
import React, { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Search,
  Sparkles,
  Target,
  X,
  Home as HomeIcon,
  Compass,
  LibraryBig,
  Route,
  GraduationCap,
  UserRound,
  LogOut,
  Heart,
  TrendingUp,
  Atom,
  FileText,
  Flower2,
  Star,
  Flame,
  SlidersHorizontal,
  ChartNoAxesColumnIncreasing,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import BookCover from "../components/BookCover";

const API = import.meta.env.VITE_API_URL || "http://localhost:5001";
const EXAMPLES = [
  "Beginner AI & machine learning",
  "A book for a quiet evening",
  "Learn something in 20 minutes",
];
const CATEGORIES = [
  { label: "Fiction", query: "fiction", icon: BookOpen, tone: "violet" },
  { label: "Non-Fiction", query: "non-fiction", icon: FileText, tone: "blue" },
  { label: "Science & Tech", query: "science technology", icon: Atom, tone: "cyan" },
  { label: "Self-help", query: "self-help", icon: Flower2, tone: "orange" },
  { label: "Fantasy", query: "fantasy", icon: Star, tone: "indigo" },
  { label: "Romance", query: "romance", icon: Heart, tone: "pink" },
  { label: "Mystery", query: "mystery", icon: Search, tone: "blue" },
];

const accessLabel = (status) => {
  const labels = {
    "full-read": "Read now",
    "external-read": "Online access",
    "library-available": "Library available",
  };
  return labels[status] || (status === "preview" ? "Preview" : status === "unavailable" || status === "metadata-only" ? "Access options" : "Explore book");
};

const uniqueBooks = (...groups) => {
  const seen = new Set();
  return groups.flatMap((group) => Array.isArray(group) ? group : []).filter((book) => {
    const key = String(book?._id || `${book?.title || ""}-${book?.author || ""}`).toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

function ExploreBookCard({ book, onOpen, compact = false }) {
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`libris-explore-book-card group ${compact ? "is-compact" : ""}`}
    >
      <button type="button" className="libris-explore-cover-button" onClick={() => onOpen(book)} aria-label={`Open ${book?.title || "book"}`}>
        <div className="libris-explore-cover">
          <BookCover
            coverUrl={book?.coverImageUrl}
            isbn={book?.isbn}
            source={book?.source}
            externalId={book?.externalId}
            title={book?.title}
            author={book?.author}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
          {!compact && book?.accessStatus && (
            <span className={`libris-explore-access ${book.accessStatus === "full-read" ? "is-readable" : ""}`}>
              {book.accessStatus === "full-read" && <CheckCircle2 size={11} />}
              {accessLabel(book.accessStatus)}
            </span>
          )}
        </div>
      </button>
      <div className="libris-explore-book-copy">
        <button type="button" onClick={() => onOpen(book)} className="libris-explore-book-title">
          {book?.title || "Untitled"}
        </button>
        <p className="libris-explore-book-author">{book?.author || "Unknown author"}</p>
        {book?.category && !compact && <span className="libris-explore-tag">{String(book.category).split(/[;,]/)[0]}</span>}
        {!compact && (
          <div className="libris-explore-card-bottom">
            <span className="libris-explore-rating"><span>★</span> {Number(book?.averageRating || book?.rating || 4.5).toFixed(1)}</span>
            <button type="button" className="libris-explore-save" onClick={() => onOpen(book)} aria-label={`View ${book?.title || "book"} details`}><ArrowRight size={14} /></button>
          </div>
        )}
      </div>
    </motion.article>
  );
}

function Explore() {
  const username = localStorage.getItem("username") || "Reader";
  const token = localStorage.getItem("token");
  const navigate = useNavigate();
  const searchInputRef = useRef(null);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [feed, setFeed] = useState(null);
  const [feedLoading, setFeedLoading] = useState(true);
  const [intent, setIntent] = useState("");
  const [interpretedQuery, setInterpretedQuery] = useState("");
  const [searchedQuery, setSearchedQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [readableOnly, setReadableOnly] = useState(false);
  const [sortBy, setSortBy] = useState("relevance");
  const requestRef = useRef(0);

  useEffect(() => {
    if (!token) {
      navigate("/");
      return;
    }
    let cancelled = false;
    const loadExploreFeed = async () => {
      setFeedLoading(true);
      try {
        const response = await axios.get(`${API}/api/books/feed`, {
          headers: { Authorization: `Bearer ${token}` },
          timeout: 20000,
        });
        if (!cancelled) setFeed(response.data || {});
      } catch (err) {
        console.error("LIBRIS explore feed failed:", err);
        if (!cancelled) setFeed(null);
      } finally {
        if (!cancelled) setFeedLoading(false);
      }
    };
    loadExploreFeed();
    return () => { cancelled = true; };
  }, [token, navigate]);

  const search = async (value = query) => {
    const clean = value.trim();
    if (!clean) {
      searchInputRef.current?.focus();
      return;
    }

    const requestId = ++requestRef.current;
    setQuery(clean);
    setLoading(true);
    setError("");
    setSearchedQuery(clean);

    try {
      const response = await axios.get(`${API}/api/books/search/platform`, {
        params: { query: clean },
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        timeout: 25000,
      });
      if (requestId !== requestRef.current) return;
      const data = response.data || {};
      setIntent(data.intent || "");
      setInterpretedQuery(data.interpretedQuery || data.query || clean);
      setResults(Array.isArray(data.books) ? data.books : []);
      if (!data.books?.length) setError("No matching resources were found. Try a topic, genre, author, mood, or reading goal.");
    } catch (err) {
      if (requestId !== requestRef.current) return;
      setResults([]);
      setIntent("");
      setInterpretedQuery("");
      setError(err.response?.data?.message || "LIBRIS could not search the catalogue right now. Please try again.");
    } finally {
      if (requestId === requestRef.current) setLoading(false);
    }
  };

  const openBook = (book) => {
    if (!book) return;
    if (book?.source === "gutenberg" && book.sourceId) {
      navigate(`/reader/gutenberg:${book.sourceId}`);
      return;
    }
    if (book?.source === "local" && book._id) {
      navigate(`/book/${book._id}`);
      return;
    }
    const destination = book?.readUrl || book?.previewUrl || book?.infoUrl;
    if (destination) window.open(destination, "_blank", "noopener,noreferrer");
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate("/");
  };

  const featuredBooks = useMemo(
    () => uniqueBooks(feed?.recommended, feed?.hiddenGems, feed?.fresh).slice(0, 5),
    [feed]
  );
  const trendingBooks = useMemo(
    () => uniqueBooks(feed?.trending, feed?.popular, feed?.recommended, feed?.fresh).slice(0, 5),
    [feed]
  );
  const trendingRail = useMemo(
    () => uniqueBooks(feed?.trending, feed?.fresh, feed?.hiddenGems, feed?.recommended).slice(0, 5),
    [feed]
  );
  const visibleResults = useMemo(() => {
    let visible = readableOnly
      ? results.filter((book) => book?.platformReadable === true || book?.accessStatus === "full-read" || book?.accessStatus === "external-read")
      : results;
    if (sortBy === "title") visible = [...visible].sort((a, b) => String(a?.title || "").localeCompare(String(b?.title || "")));
    if (sortBy === "author") visible = [...visible].sort((a, b) => String(a?.author || "").localeCompare(String(b?.author || "")));
    return visible;
  }, [results, readableOnly, sortBy]);

  const focusSearch = () => {
    searchInputRef.current?.focus();
    searchInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const dashboardNav = [
    { label: "Home", to: "/home", icon: HomeIcon },
    { label: "Explore", to: "/explore", icon: Compass },
    { label: "My Library", to: "/my-library", icon: LibraryBig },
    { label: "Learning Paths", to: "/learning-paths", icon: GraduationCap },
    { label: "Journey", to: "/journey", icon: Route },
  ];

  return (
    <div className="libris-home-shell libris-explore-shell">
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
            <p className="libris-sidebar-ai-copy">Discover a new genre, find a hidden gem, or ask LIBRIS for a recommendation.</p>
            <button type="button" onClick={focusSearch}>Ask LIBRIS <ArrowRight size={14} /></button>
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
            <button type="button" className="libris-topbar-search" onClick={focusSearch}><Search size={16} /><span>Search books, topics, authors...</span><kbd>⌘ K</kbd></button>
            <button type="button" className="libris-topbar-icon" onClick={() => navigate("/profile")} aria-label="Open profile"><UserRound size={18} /></button>
            <button type="button" className="libris-topbar-logout" onClick={handleLogout}><LogOut size={15} /><span>Log out</span></button>
          </div>
        </header>

        <main className="libris-explore-page">
          <div className="libris-explore-layout">
            <div className="libris-explore-primary">
              <section className="libris-explore-hero">
                <div className="libris-explore-hero-image" aria-hidden="true" />
                <div className="libris-explore-hero-overlay" aria-hidden="true" />
                <div className="libris-explore-hero-content">
                  <p className="libris-explore-eyebrow"><Sparkles size={13} /> EXPLORE</p>
                  <h1>Find Your Next Read</h1>
                  <p className="libris-explore-hero-description">Discover new genres, trending books, and hidden gems<br className="hidden sm:block" /> that match your interests.</p>
                  <form className="libris-explore-search-form" onSubmit={(event) => { event.preventDefault(); search(); }}>
                    <Search size={18} />
                    <input ref={searchInputRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by book title, author or genre..." aria-label="Search books, authors or genres" />
                    {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search"><X size={15} /></button>}
                    <button type="button" className="libris-explore-filter-trigger" onClick={() => setFiltersOpen((value) => !value)} aria-label="Toggle search filters"><SlidersHorizontal size={17} /></button>
                    <button type="submit" className="libris-explore-search-submit" disabled={loading || !query.trim()}>{loading ? "Searching…" : "Search"} <ArrowRight size={15} /></button>
                  </form>
                  <div className="libris-explore-suggestions">
                    {EXAMPLES.map((example) => <button key={example} type="button" onClick={() => { setQuery(example); search(example); }}>{example}<ArrowRight size={11} /></button>)}
                  </div>
                </div>
              </section>

              <section className="libris-explore-section libris-explore-category-section">
                <div className="libris-explore-section-heading">
                  <h2>Browse by Category</h2>
                  <button type="button" onClick={() => { setQuery("popular book genres"); search("popular book genres"); }}>View all <ArrowRight size={14} /></button>
                </div>
                <div className="libris-explore-categories">
                  {CATEGORIES.map(({ label, query: categoryQuery, icon: Icon, tone }) => (
                    <button key={label} type="button" className={`libris-explore-category tone-${tone}`} onClick={() => search(categoryQuery)}>
                      <span className="libris-explore-category-icon"><Icon size={25} strokeWidth={1.8} /></span>
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </section>

              {searchedQuery ? (
                <section className="libris-explore-section libris-explore-results">
                  <div className="libris-explore-section-heading libris-explore-results-heading">
                    <div><p className="libris-explore-section-kicker">SMART DISCOVERY</p><h2>{`Results for “${searchedQuery}”`}</h2></div>
                    <button type="button" onClick={() => { setSearchedQuery(""); setResults([]); setError(""); setIntent(""); setInterpretedQuery(""); }}>Back to Explore <X size={14} /></button>
                  </div>

                  <AnimatePresence>
                    {filtersOpen && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="libris-explore-filter-panel">
                        <label><input type="checkbox" checked={readableOnly} onChange={(event) => setReadableOnly(event.target.checked)} /> Verified online access only</label>
                        <label className="libris-explore-sort">Sort by
                          <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
                            <option value="relevance">Relevance</option><option value="title">Title</option><option value="author">Author</option>
                          </select>
                        </label>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {intent && <div className="libris-explore-understood"><Target size={16} /><div><strong>LIBRIS understood</strong><p>{intent}{interpretedQuery && interpretedQuery !== searchedQuery ? ` · Search concepts: ${interpretedQuery}` : ""}</p></div></div>}
                  {loading && <div className="libris-explore-loading">{Array.from({ length: 5 }).map((_, index) => <div key={index} />)}</div>}
                  {!loading && error && <div className="libris-explore-empty"><BookOpen size={32} /><strong>{error}</strong><span>Try a different topic, genre, author, mood, or reading goal.</span><button type="button" onClick={() => search()}>Try again <ArrowRight size={14} /></button></div>}
                  {!loading && !error && visibleResults.length > 0 && <div className="libris-explore-featured-grid">{visibleResults.map((book) => <ExploreBookCard key={`${book.source || "local"}:${book._id || book.title}`} book={book} onOpen={openBook} />)}</div>}
                  {!loading && !error && visibleResults.length === 0 && <div className="libris-explore-empty"><BookOpen size={32} /><strong>No books match these filters.</strong><span>Try turning off “Verified online access only”.</span></div>}
                </section>
              ) : (
                <>
                  <section className="libris-explore-section">
                    <div className="libris-explore-section-heading"><h2>Featured Books</h2><button type="button" onClick={() => search("featured books for curious readers")}>View all <ArrowRight size={14} /></button></div>
                    {feedLoading ? <div className="libris-explore-loading is-featured">{Array.from({ length: 5 }).map((_, index) => <div key={index} />)}</div> : featuredBooks.length ? <div className="libris-explore-featured-grid">{featuredBooks.map((book) => <ExploreBookCard key={`${book.source || "local"}:${book._id || book.title}`} book={book} onOpen={openBook} />)}</div> : <div className="libris-explore-inline-empty"><BookOpen size={17} /> Your featured collection will appear here when the catalogue is available.</div>}
                  </section>

                  <section className="libris-explore-section">
                    <div className="libris-explore-section-heading"><h2><Flame size={19} className="libris-explore-flame" /> Trending Now</h2><button type="button" onClick={() => search("trending popular books")}>View all <ArrowRight size={14} /></button></div>
                    {feedLoading ? <div className="libris-explore-trending-grid">{Array.from({ length: 5 }).map((_, index) => <div key={index} />)}</div> : trendingRail.length ? <div className="libris-explore-trending-grid">{trendingRail.map((book) => <ExploreBookCard key={`${book.source || "local"}:${book._id || book.title}`} book={book} onOpen={openBook} compact />)}</div> : <div className="libris-explore-inline-empty"><TrendingUp size={17} /> Trending books will appear here as resources are available.</div>}
                  </section>
                </>
              )}
            </div>

            <aside className="libris-explore-aside">
              <section className="libris-explore-side-panel">
                <div className="libris-explore-side-heading"><h2><ChartNoAxesColumnIncreasing size={18} /> Trending Books</h2><button type="button" onClick={() => search("trending books")}>View all <ArrowRight size={12} /></button></div>
                <div className="libris-explore-trending-list">
                  {trendingBooks.length ? trendingBooks.map((book, index) => (
                    <button type="button" key={`${book.source || "local"}:${book._id || book.title}`} className="libris-explore-trending-item" onClick={() => openBook(book)}>
                      <span className="libris-explore-rank">{index + 1}</span>
                      <span className="libris-explore-mini-cover"><BookCover coverUrl={book?.coverImageUrl} isbn={book?.isbn} source={book?.source} externalId={book?.externalId} title={book?.title} author={book?.author} className="h-full w-full object-cover" /></span>
                      <span className="libris-explore-trending-copy"><strong>{book?.title || "Untitled"}</strong><small>{book?.author || "Unknown author"}</small><span className="libris-explore-mini-tags"><em>{String(book?.category || "Reading").split(/[;,]/)[0]}</em></span></span>
                    </button>
                  )) : <p className="libris-explore-side-empty">{feedLoading ? "Finding books for you…" : "Trending picks will appear here."}</p>}
                </div>
              </section>

              <section className="libris-explore-side-promo">
                <div className="libris-explore-promo-art"><Sparkles size={27} /><BookOpen size={44} /><Star size={20} /></div>
                <p className="libris-explore-promo-kicker">EXPLORE MORE</p>
                <h3>Not sure what to read next?</h3>
                <p>Get smart recommendations based on your interests and reading goals.</p>
                <button type="button" onClick={() => { setQuery("Recommend a surprising book based on my interests"); search("Recommend a surprising book based on my interests"); }}>Take a Quick Quiz <ArrowRight size={13} /></button>
              </section>

              <section className="libris-explore-quote">
                <span>“</span>
                <blockquote>“A reader lives a thousand lives before he dies.”</blockquote>
                <p>— George R. R. Martin</p>
              </section>
            </aside>
          </div>
          <footer className="libris-explore-footer"><span>LIBRIS · YOUR PERSONAL LIBRARY</span><span>Discover something worth reading.</span></footer>
        </main>
      </div>
    </div>
  );
}

export default Explore;
