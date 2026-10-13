import {
  BookOpen,
  Search,
  Sparkles,
  ShieldCheck,
  ArrowRight,
  Compass,
  Tag,
} from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";

const fallbackCover = "https://placehold.co/400x600/e9e7ff/4c1d95?text=No+Cover";

export default function BookUnavailable() {
  const location = useLocation();
  const navigate = useNavigate();
  const data = location.state || {};
  const recommendations = Array.isArray(data.recommendations) ? data.recommendations : [];
  const searchedTitle = data.searchedTitle || data.query || "This book";
  const username = localStorage.getItem("username") || "User";

  const openRecommendation = (book) => {
    if (book.source === "gutenberg" && book.sourceId) {
      navigate(`/reader/gutenberg:${book.sourceId}`);
      return;
    }
    if (book._id) navigate(`/book/${book._id}`);
  };

  return (
    <div className="min-h-screen bg-[#faf9fc]">
      <Navbar username={username} />

      <main className="mx-auto max-w-7xl px-6 py-10 md:px-10 md:py-14">
        <section className="relative overflow-hidden rounded-[2rem] border border-purple-100 bg-gradient-to-br from-purple-950 via-indigo-900 to-slate-950 p-8 text-white shadow-2xl md:p-14">
          <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-purple-500/20 blur-3xl" />
          <div className="absolute -bottom-24 left-20 h-72 w-72 rounded-full bg-indigo-400/10 blur-3xl" />

          <div className="relative grid gap-10 md:grid-cols-[1fr_auto] md:items-center">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-bold text-purple-100">
                <Compass className="h-4 w-4" />
                DISCOVERY MODE
              </div>

              <h1 className="mt-6 text-4xl font-black tracking-tight md:text-6xl">
                {searchedTitle}
                <span className="block text-purple-300">isn't available here yet.</span>
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-7 text-purple-100/80 md:text-lg">
                Instead of sending you to a dead end, LIBRIS searched its verified
                reading catalog and found books chosen for their genre, themes,
                quality and similarity.
              </p>

              <button
                onClick={() => navigate("/home")}
                className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 font-bold text-purple-900 shadow-lg transition hover:-translate-y-0.5"
              >
                <Search className="h-4 w-4" />
                Search the catalog
              </button>
            </div>

            <div className="hidden h-36 w-36 rotate-6 items-center justify-center rounded-[2rem] border border-white/10 bg-white/10 md:flex">
              <BookOpen className="h-16 w-16 text-purple-200" />
            </div>
          </div>
        </section>

        <section className="mt-14">
          <div className="mb-8">
            <div className="inline-flex items-center gap-2 rounded-full bg-purple-50 px-3 py-1.5 text-sm font-bold text-purple-700">
              <Sparkles className="h-4 w-4" />
              INTELLIGENT ALTERNATIVES
            </div>
            <h2 className="mt-3 text-3xl font-black tracking-tight text-gray-950 md:text-4xl">
              Don't stop at unavailable.
            </h2>
            <p className="mt-2 max-w-2xl text-gray-500">
              These aren't random catalog fillers. Each pick comes from the
              verified LIBRIS reading collection and is ranked against what you searched.
            </p>
          </div>

          {recommendations.length ? (
            <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {recommendations.map((book) => (
                <button
                  key={`${book.source || "local"}:${book.sourceId || book._id}`}
                  onClick={() => openRecommendation(book)}
                  className="group text-left"
                >
                  <div className="relative aspect-[2/3] overflow-hidden rounded-2xl bg-white shadow-md transition duration-500 group-hover:-translate-y-2 group-hover:shadow-2xl">
                    <img
                      src={book.coverImageUrl || fallbackCover}
                      alt={book.title}
                      className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                      onError={(event) => { event.currentTarget.src = fallbackCover; }}
                    />
                    <div className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-emerald-50/95 px-2 py-1 text-[10px] font-bold text-emerald-700 shadow-sm">
                      <ShieldCheck className="h-3 w-3" />
                      Verified
                    </div>
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent p-3 pt-12">
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-1 text-[10px] font-bold text-white backdrop-blur">
                        <ArrowRight className="h-3 w-3" />
                        Read
                      </span>
                    </div>
                  </div>

                  <h3 className="mt-3 line-clamp-2 font-bold text-gray-900 group-hover:text-purple-700">
                    {book.title}
                  </h3>
                  <p className="mt-1 line-clamp-1 text-sm text-gray-500">
                    {book.author || "Unknown Author"}
                  </p>

                  <div className="mt-2 flex items-center gap-1.5 text-[11px] font-semibold text-purple-600">
                    <Tag className="h-3 w-3" />
                    {book.recommendationReason || book.category || "Similar discovery"}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-purple-200 bg-white p-12 text-center">
              <BookOpen className="mx-auto h-10 w-10 text-purple-400" />
              <h3 className="mt-4 text-xl font-bold text-gray-900">We're still expanding this shelf.</h3>
              <p className="mx-auto mt-2 max-w-lg text-gray-500">
                Try another title or browse the discovery catalog for books that
                are available to read right now.
              </p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
