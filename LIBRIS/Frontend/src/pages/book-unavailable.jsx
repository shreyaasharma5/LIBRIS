import { BookOpen, Search, Sparkles, ShieldCheck } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";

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
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50">
      <Navbar username={username} />
      <main className="mx-auto max-w-6xl px-6 py-16 md:px-10">
        <section className="mx-auto max-w-3xl rounded-[2rem] border border-purple-100 bg-white p-10 text-center shadow-xl md:p-14">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-purple-100 to-pink-100"><BookOpen className="h-10 w-10 text-purple-600" /></div>
          <p className="mt-7 text-sm font-bold uppercase tracking-[0.22em] text-purple-600">LIBRIS availability</p>
          <h1 className="mt-3 text-3xl font-black text-gray-900 md:text-5xl">{searchedTitle} is not currently available.</h1>
          <p className="mx-auto mt-5 max-w-xl leading-relaxed text-gray-500">We checked the LIBRIS collection and supported legal full-text sources. We only show a book as available when its readable content can actually be verified.</p>
          <button onClick={() => navigate("/home")} className="mt-8 inline-flex items-center gap-2 rounded-full border border-purple-200 bg-purple-50 px-6 py-3 font-semibold text-purple-700 hover:bg-purple-100"><Search className="h-4 w-4" /> Search LIBRIS again</button>
        </section>

        <section className="mt-14">
          <div className="mb-7"><div className="inline-flex items-center gap-2 rounded-full bg-purple-50 px-3 py-1.5 text-sm font-bold text-purple-700"><Sparkles className="h-4 w-4" /> Verified reading alternatives</div><h2 className="mt-3 text-3xl font-black text-gray-900">Similar Recommendations for You</h2><p className="mt-2 text-gray-500">Every recommendation below has verified full-text content and can be read directly inside LIBRIS.</p></div>
          {recommendations.length ? (
            <div className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-6">
              {recommendations.map((book) => (
                <button key={`${book.source || "local"}:${book._id}`} onClick={() => openRecommendation(book)} className="group text-left">
                  <div className="relative aspect-[2/3] overflow-hidden rounded-2xl bg-white shadow-md transition-all duration-300 group-hover:-translate-y-2 group-hover:shadow-xl"><img src={book.coverImageUrl || "https://placehold.co/400x600/e9e7ff/4c1d95?text=No+Cover"} alt={book.title} className="h-full w-full object-cover" /><span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-emerald-50/95 px-2 py-1 text-[10px] font-bold text-emerald-700 shadow-sm"><ShieldCheck className="h-3 w-3" /> Verified</span></div>
                  <h3 className="mt-3 line-clamp-2 font-bold text-gray-900 group-hover:text-purple-700">{book.title}</h3>
                  <p className="mt-1 line-clamp-1 text-sm text-gray-500">{book.author}</p>
                  <span className="mt-2 inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">Read on LIBRIS</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-purple-200 bg-white p-10 text-center text-gray-500">We couldn't find a closely matching verified full-text book in the supported LIBRIS collection yet.</div>
          )}
        </section>
      </main>
    </div>
  );
}
