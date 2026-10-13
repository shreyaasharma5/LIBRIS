import React, { useEffect, useRef, useState } from "react";
import axios from "axios";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Filter,
  Search,
  Sparkles,
  Target,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";

const API = import.meta.env.VITE_API_URL || "http://localhost:5001";
const FALLBACK_COVER = "https://placehold.co/240x340?text=LIBRIS";

const EXAMPLES = [
  "I want a beginner-friendly psychology book under 200 pages",
  "I want to learn machine learning from scratch",
  "Something philosophical but easy to understand",
  "Books like Frankenstein with a darker atmosphere",
];

const accessLabel = (status) => {
  const labels = {
    "full-read": "Read now",
    "external-read": "External reading",
    "library-available": "Library available",
  };
  return labels[status] || "Verified access";
};

function ResultCard({ book, onOpen }) {
  const [image, setImage] = useState(book?.coverImageUrl || FALLBACK_COVER);

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="group overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-2xl"
    >
      <div className="relative aspect-[3/4] overflow-hidden bg-slate-100">
        <img
          src={image}
          alt={book?.title || "Book cover"}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          onError={() => setImage(FALLBACK_COVER)}
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600/95 px-2.5 py-1 text-[11px] font-bold text-white shadow-lg">
            <CheckCircle2 className="h-3 w-3" />
            {accessLabel(book?.accessStatus)}
          </span>
        </div>
      </div>
      <div className="p-4">
        <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-purple-600">
          {book?.source || "LIBRIS"}
        </p>
        <h3 className="line-clamp-2 min-h-[3rem] text-base font-bold text-slate-900">
          {book?.title || "Untitled"}
        </h3>
        <p className="mt-1 truncate text-sm text-slate-500">{book?.author || "Unknown author"}</p>
        {book?.category && <p className="mt-2 text-xs text-slate-400">{book.category}</p>}
        <button
          type="button"
          onClick={() => onOpen(book)}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-purple-700"
        >
          <BookOpen className="h-4 w-4" />
          {book?.source === "gutenberg" ? "Read on LIBRIS" : "Open resource"}
          {book?.source !== "gutenberg" && <ExternalLink className="h-3.5 w-3.5" />}
        </button>
      </div>
    </motion.article>
  );
}

function Explore() {
  const username = localStorage.getItem("username") || "Reader";
  const token = localStorage.getItem("token");
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [intent, setIntent] = useState("");
  const [interpretedQuery, setInterpretedQuery] = useState("");
  const [searchedQuery, setSearchedQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [readableOnly, setReadableOnly] = useState(true);
  const requestRef = useRef(0);

  useEffect(() => {
    if (!token) navigate("/");
  }, [token, navigate]);

  const search = async (value = query) => {
    const clean = value.trim();
    if (!clean) return;

    const requestId = ++requestRef.current;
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

      if (!data.books?.length) {
        setError("No matching readable resources were found in the current LIBRIS catalogue.");
      }
    } catch (err) {
      if (requestId !== requestRef.current) return;
      setResults([]);
      setIntent("");
      setInterpretedQuery("");
      setError(err.response?.data?.message || "LIBRIS could not find a matching resource right now.");
    } finally {
      if (requestId === requestRef.current) setLoading(false);
    }
  };

  const openBook = (book) => {
    if (book?.source === "gutenberg" && book.sourceId) {
      navigate(`/reader/gutenberg:${book.sourceId}`);
      return;
    }
    if (book?.source === "local" && book._id) {
      navigate(`/book/${book._id}`);
      return;
    }
    if (book?.readUrl) window.open(book.readUrl, "_blank", "noopener,noreferrer");
  };

  const visibleResults = readableOnly
    ? results.filter((book) => book?.platformReadable !== false)
    : results;

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_right,_rgba(124,58,237,0.13),_transparent_35%),linear-gradient(135deg,#f8fafc,#f5f3ff_55%,#fff1f2)] text-slate-900">
      <Navbar username={username} />

      <main className="mx-auto max-w-7xl px-5 py-10 lg:px-8">
        <section className="relative overflow-hidden rounded-[2rem] bg-slate-950 px-6 py-10 text-white shadow-2xl sm:px-10 lg:py-14">
          <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-purple-700/30 blur-3xl" />
          <div className="absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-blue-600/20 blur-3xl" />

          <div className="relative max-w-4xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-purple-200">
              <Sparkles className="h-4 w-4" /> Smart Discovery
            </div>
            <h1 className="max-w-3xl text-4xl font-black tracking-tight sm:text-5xl lg:text-6xl">
              Search the way you <span className="text-purple-300">think.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-slate-300 sm:text-lg">
              Tell LIBRIS what you want in normal language. We interpret the request, expand the useful concepts, retrieve matching resources, and verify readable access before showing them.
            </p>

            <form
              className="mt-8 flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/10 p-2 backdrop-blur sm:flex-row"
              onSubmit={(event) => {
                event.preventDefault();
                search();
              }}
            >
              <div className="flex min-w-0 flex-1 items-center rounded-xl bg-white px-4 py-3 text-slate-900">
                <Search className="mr-3 h-5 w-5 flex-shrink-0 text-slate-400" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="e.g. beginner-friendly psychology under 200 pages"
                  className="min-w-0 flex-1 bg-transparent text-sm outline-none sm:text-base"
                />
                {query && (
                  <button type="button" onClick={() => setQuery("")} className="ml-2 text-slate-400 hover:text-slate-700" aria-label="Clear search">
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                disabled={loading || !query.trim()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? "Understanding..." : "Discover"}
                {!loading && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>

            <div className="mt-5 flex flex-wrap gap-2">
              {EXAMPLES.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => {
                    setQuery(example);
                    search(example);
                  }}
                  className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-300 transition hover:bg-white/10 hover:text-white"
                >
                  {example}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="mt-10">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-purple-600">Discovery results</p>
              <h2 className="mt-1 text-2xl font-black sm:text-3xl">
                {searchedQuery ? `Results for “${searchedQuery}”` : "Describe what you want to read"}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setFiltersOpen((value) => !value)}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold shadow-sm"
            >
              <Filter className="h-4 w-4" /> Filters
            </button>
          </div>

          <AnimatePresence>
            {filtersOpen && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                <div className="mt-4 flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-700">
                    <input type="checkbox" checked={readableOnly} onChange={(event) => setReadableOnly(event.target.checked)} className="h-4 w-4 accent-purple-600" />
                    Show verified readable resources only
                  </label>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {searchedQuery && (intent || interpretedQuery) && (
            <div className="mt-5 grid gap-4 md:grid-cols-[1fr_auto]">
              <div className="rounded-2xl border border-purple-100 bg-purple-50/80 p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-purple-700">
                  <Target className="h-4 w-4" /> LIBRIS understood
                </div>
                {intent && <p className="mt-2 text-sm font-semibold text-slate-800">{intent}</p>}
                {interpretedQuery && interpretedQuery !== searchedQuery && (
                  <p className="mt-1 text-xs text-slate-500">Retrieval terms: {interpretedQuery}</p>
                )}
              </div>
              <div className="flex items-center rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="mr-2 h-4 w-4" /> Access-aware results
              </div>
            </div>
          )}

          {loading && (
            <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {Array.from({ length: 5 }).map((_, index) => <div key={index} className="h-96 animate-pulse rounded-3xl bg-white/70" />)}
            </div>
          )}

          {!loading && error && (
            <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm">
              <BookOpen className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-4 font-semibold text-slate-700">{error}</p>
              <p className="mt-2 text-sm text-slate-400">Try describing the topic, level, mood, purpose, or reading constraints.</p>
            </div>
          )}

          {!loading && !error && visibleResults.length > 0 && (
            <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {visibleResults.map((book) => <ResultCard key={`${book.source || "local"}:${book._id}`} book={book} onOpen={openBook} />)}
            </div>
          )}

          {!loading && !searchedQuery && (
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {[
                ["Intent", "Understand what you mean, not just the words you typed."],
                ["Retrieval", "Use the interpreted concepts to search the LIBRIS resource catalogue."],
                ["Verification", "Keep access-aware results separate from metadata-only records."],
              ].map(([title, text]) => (
                <div key={title} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                  <p className="text-sm font-bold text-purple-600">{title}</p>
                  <p className="mt-2 text-sm leading-6 text-slate-500">{text}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default Explore;
