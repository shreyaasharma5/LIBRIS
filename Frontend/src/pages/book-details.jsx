import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { jwtDecode } from "jwt-decode";
import {
  Heart,
  ShoppingCart,
  Star,
  RefreshCw,
  Bookmark,
  Clock,
  BookOpen,
  CheckCircle2,
  Sparkles,
  Target,
  ShieldCheck,
  ArrowRight,
  Brain,
} from "lucide-react";
import DashboardShell from "../components/DashboardShell";
import BookCover from "../components/BookCover";

const API = import.meta.env.VITE_API_URL || "http://localhost:5001";

const BookDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [book, setBook] = useState(null);
  const [similarBooks, setSimilarBooks] = useState([]);
  const [personalFit, setPersonalFit] = useState(null);
  const [error, setError] = useState(null);
  const [isInWishlist, setIsInWishlist] = useState(false);
  const [wishlist, setWishlist] = useState([]);
  const [userId, setUserId] = useState(null);
  const [loadingFit, setLoadingFit] = useState(true);

  const username = localStorage.getItem("username") || "User";

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (token) {
      try {
        const decoded = jwtDecode(token);
        setUserId(decoded.id || decoded._id);
      } catch {
        console.error("Invalid token");
      }
    }

    fetchBookDetails();
    fetchWishlist();
    fetchPersonalFit();
  }, [id]);

  const authHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  });

  const fetchBookDetails = async () => {
    try {
      const response = await axios.get(`${API}/api/books/${id}`, {
        headers: authHeaders(),
      });

      setBook(response.data.book);
      setSimilarBooks(response.data.similarBooks || []);
    } catch {
      setError("Failed to load book details. Please try again.");
    }
  };

  const fetchPersonalFit = async () => {
    setLoadingFit(true);
    try {
      const response = await axios.get(`${API}/api/recommendations/book/${id}/fit`, {
        headers: authHeaders(),
        timeout: 15000,
      });
      setPersonalFit(response.data || null);
    } catch (err) {
      console.error("Personal fit loading failed:", err);
      setPersonalFit(null);
    } finally {
      setLoadingFit(false);
    }
  };

  const fetchWishlist = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      const response = await axios.get(`${API}/api/wishlist`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const currentWishlist = response.data.wishlist || [];
      setWishlist(currentWishlist);
      setIsInWishlist(currentWishlist.some((item) => String(item._id) === String(id)));
    } catch (err) {
      console.error("Error fetching wishlist:", err);
    }
  };

  const toggleWishlist = async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      alert("Please log in to manage your wishlist.");
      return;
    }

    try {
      if (isInWishlist) {
        await axios.delete(`${API}/api/wishlist/remove/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setIsInWishlist(false);
        alert("Book removed from wishlist.");
      } else {
        await axios.post(`${API}/api/wishlist/add`, { bookId: id }, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setIsInWishlist(true);
        alert("Book added to wishlist!");
      }

      fetchWishlist();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update wishlist. Try again.");
    }
  };

  const handleBorrowRequest = async () => {
    const token = localStorage.getItem("token");

    if (!token || !userId) {
      alert("Please log in as a student to borrow books.");
      return;
    }

    try {
      const response = await axios.post(`${API}/api/request/borrow`, {
        userId,
        bookId: id,
      }, {
        headers: { Authorization: `Bearer ${token}` },
      });

      alert(response.data.message || "Borrow request sent successfully.");
    } catch (err) {
      alert(err.response?.data?.message || "Failed to send borrow request.");
    }
  };

  const handleReadBook = () => {
    if (!book?.platformReadable || !book?.readUrl) {
      alert("This book is not currently available for online reading on LIBRIS.");
      return;
    }

    // OpenStax is an external HTML textbook, not a plain-text file that
    // LIBRIS can safely render inside its own reader. Open the official
    // source directly instead of scraping its HTML into the reading pane.
    const provider = String(book?.source || book?.provider || "").toLowerCase();
    const isOpenStax = provider.includes("openstax") || String(book?.readUrl || "").includes("openstax.org");

    if (isOpenStax || book?.accessStatus === "external-read") {
      window.open(book.readUrl, "_blank", "noopener,noreferrer");
      return;
    }

    navigate(`/smart-reading/${id}`);
  };

  if (error) {
    return (
      <DashboardShell context="BOOK DETAILS" className="libris-book-shell">
        <div className="libris-book-details-page mx-auto w-full px-4 py-10 sm:px-6 lg:px-8">
          <div className="libris-unified-state"><strong>We couldn’t load this book</strong><p>{error}</p><button type="button" onClick={() => window.location.reload()}>Try again</button></div>
        </div>
      </DashboardShell>
    );
  }

  if (!book) {
    return (
      <DashboardShell context="BOOK DETAILS" className="libris-book-shell">
        <div className="libris-book-details-page mx-auto w-full px-4 py-10 sm:px-6 lg:px-8">
          <div className="libris-unified-state">Loading book details…</div>
        </div>
      </DashboardShell>
    );
  }

  const isReadable = Boolean(book.platformReadable && book.readUrl);
  const isBorrowable = book.availability === "available" && book.quantity > 0;
  const fit = personalFit?.fit;
  const recommendations = personalFit?.recommendations || [];

  return (
    <DashboardShell context="BOOK DETAILS" className="libris-book-shell">
      <div className="libris-book-details-page mx-auto w-full px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="relative lg:col-span-3">
            <div className="sticky top-24">
              <div className="group relative">
                <div className="absolute -inset-1 rounded-3xl bg-gradient-to-r from-pink-600 to-purple-600 opacity-20 blur transition duration-700 group-hover:opacity-50" />
                <div className="relative overflow-hidden rounded-3xl bg-white shadow-2xl">
                  <BookCover
                    coverUrl={book.coverImageUrl}
                    isbn={book.isbn}
                    source={book.source}
                    externalId={book.externalId}
                    title={book.title}
                    author={book.author}
                    className="h-auto w-full"
                  />
                </div>
              </div>

              <button
                onClick={toggleWishlist}
                className="absolute right-4 top-4 rounded-full bg-white/90 p-3 text-gray-700 shadow-lg backdrop-blur transition hover:scale-105"
              >
                <Heart className={`h-6 w-6 ${isInWishlist ? "fill-red-500 text-red-500" : ""}`} />
              </button>
            </div>
          </div>

          <div className="space-y-6 lg:col-span-6">
            <div className="flex flex-wrap gap-2">
              <span className={`flex items-center rounded-full px-3 py-1.5 text-sm font-semibold ${isReadable ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-600"}`}>
                {isReadable ? <CheckCircle2 className="mr-1.5 h-4 w-4" /> : <BookOpen className="mr-1.5 h-4 w-4" />}
                {isReadable ? "Available to Read" : "Currently unavailable"}
              </span>

              <span className="flex items-center rounded-full bg-purple-100 px-3 py-1.5 text-sm font-semibold text-purple-700">
                <Bookmark className="mr-1.5 h-4 w-4" />
                {book.category}
              </span>

              {book.accessStatus && book.accessStatus !== "unverified" && (
                <span className="flex items-center rounded-full bg-slate-100 px-3 py-1.5 text-sm font-semibold capitalize text-slate-700">
                  <ShieldCheck className="mr-1.5 h-4 w-4" />
                  {String(book.accessStatus).replaceAll("-", " ")}
                </span>
              )}
            </div>

            <h1 className="bg-gradient-to-r from-pink-600 to-purple-600 bg-clip-text text-4xl font-black tracking-tight text-transparent md:text-5xl">{book.title}</h1>
            <p className="text-xl text-gray-600">By <span className="font-semibold text-gray-900">{book.author}</span></p>

            <div className="flex w-fit items-center gap-3 rounded-2xl border border-yellow-100 bg-yellow-50 px-4 py-3">
              <span className="flex items-center font-semibold text-yellow-700">
                <Star className="mr-1.5 h-5 w-5 fill-yellow-500 stroke-yellow-500" />
                {(book.rating ?? 4.5).toFixed(1)}/5
              </span>
            </div>

            {/* PERSONAL FIT */}
            <section className="overflow-hidden rounded-3xl border border-purple-100 bg-white shadow-xl">
              <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-purple-950 p-6 text-white">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-purple-200">
                      <Sparkles className="h-4 w-4" /> LIBRIS INTELLIGENCE
                    </div>
                    <h2 className="text-2xl font-black">Is this for you?</h2>
                    <p className="mt-1 text-sm text-slate-300">A personal fit based on your reader profile and this resource.</p>
                  </div>
                  {!loadingFit && fit && (
                    <div className="rounded-2xl bg-white/10 px-4 py-3 text-center backdrop-blur">
                      <div className="text-2xl font-black">{personalFit.fit.score}</div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-purple-200">Fit score</div>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-6">
                {loadingFit ? (
                  <div className="animate-pulse space-y-3">
                    <div className="h-5 w-40 rounded bg-slate-100" />
                    <div className="h-4 w-full rounded bg-slate-100" />
                    <div className="h-4 w-4/5 rounded bg-slate-100" />
                  </div>
                ) : personalFit ? (
                  <>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="rounded-full bg-purple-100 px-3 py-1.5 text-sm font-bold text-purple-700">{fit.fit}</span>
                      {personalFit.fit.profileSummary.level && (
                        <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold capitalize text-slate-600">
                          Level: {personalFit.fit.profileSummary.level.replaceAll("-", " ")}
                        </span>
                      )}
                      <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${personalFit.fit.access.usable ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                        {personalFit.fit.access.label}
                      </span>
                    </div>

                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                      {personalFit.fit.reasons.map((reason, index) => (
                        <div key={index} className="flex gap-3 rounded-2xl bg-slate-50 p-4">
                          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-purple-100 text-purple-700">
                            {index === 0 ? <Target className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                          </div>
                          <p className="text-sm leading-relaxed text-slate-600">{reason}</p>
                        </div>
                      ))}
                    </div>

                    {personalFit.fit.factors?.length > 0 && (
                      <div className="mt-5">
                        <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Match signals</p>
                        <div className="flex flex-wrap gap-2">
                          {personalFit.fit.factors.map((factor) => (
                            <span key={factor.label} className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600">
                              {factor.label}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-slate-500">Personal fit information is temporarily unavailable.</p>
                )}
              </div>
            </section>

            <div className="prose prose-lg max-w-none">
              <p className="leading-relaxed text-gray-700">{book.description || "No description available."}</p>
              <h3 className="mb-4 mt-8 text-2xl font-bold text-gray-900">Summary</h3>
              <p className="leading-relaxed text-gray-700">{book.summary || "No summary available."}</p>
            </div>

            <div className="flex flex-wrap gap-4">
              <button
                onClick={handleBorrowRequest}
                disabled={!isBorrowable}
                className="flex items-center rounded-full bg-gradient-to-r from-pink-600 to-purple-600 px-8 py-3 font-semibold text-white transition hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ShoppingCart className="mr-2 h-5 w-5" /> Borrow Book
              </button>

              {isReadable && (
                <button onClick={handleReadBook} className="flex items-center rounded-full border-2 border-purple-200 bg-white px-8 py-3 font-semibold text-gray-800 transition hover:border-purple-400 hover:shadow-lg">
                  <BookOpen className="mr-2 h-5 w-5" /> Read Online
                </button>
              )}

              {!isReadable && book.infoUrl && (
                <a
                  href={book.infoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center rounded-full border border-[#d8c6b2] bg-[#fffdf8] px-8 py-3 font-semibold text-[#5d4333] transition hover:bg-[#f5ead7]"
                >
                  <ExternalLink className="mr-2 h-5 w-5" /> View source / Get book
                </a>
              )}

              <button className="flex items-center rounded-full border-2 border-purple-200 bg-white px-8 py-3 font-semibold text-gray-800 transition hover:border-purple-400 hover:shadow-lg">
                <RefreshCw className="mr-2 h-5 w-5" /> Return Book
              </button>
            </div>
          </div>

          <aside className="space-y-5 lg:col-span-3">
            <div className="rounded-3xl border border-purple-100 bg-white/90 p-6 shadow-xl backdrop-blur">
              <h3 className="mb-5 flex items-center text-xl font-black text-gray-900">
                <Brain className="mr-2 h-5 w-5 text-purple-600" /> Recommended for you
              </h3>

              {recommendations.length === 0 ? (
                <p className="text-sm text-gray-500">Keep exploring LIBRIS to build stronger personalized recommendations.</p>
              ) : (
                <div className="space-y-4">
                  {recommendations.map((item) => (
                    <button key={item._id} onClick={() => navigate(`/book/${item._id}`)} className="group flex w-full gap-3 rounded-2xl p-2 text-left transition hover:bg-purple-50">
                      <BookCover
                        coverUrl={item.coverImageUrl}
                        isbn={item.isbn}
                        source={item.source}
                        externalId={item.externalId}
                        title={item.title}
                        author={item.author}
                        className="h-20 w-14 rounded-lg shadow"
                      />
                      <div className="min-w-0 flex-1">
                        <h4 className="line-clamp-2 text-sm font-bold text-gray-900 group-hover:text-purple-700">{item.title}</h4>
                        <p className="mt-1 truncate text-xs text-gray-500">{item.author}</p>
                        <span className="mt-2 inline-flex items-center text-[11px] font-bold text-purple-600">View <ArrowRight className="ml-1 h-3 w-3" /></span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-3xl border border-purple-100 bg-white/90 p-6 shadow-xl">
              <h3 className="mb-5 flex items-center text-xl font-black text-gray-900">
                <Clock className="mr-2 h-5 w-5 text-purple-600" /> More like this
              </h3>
              {similarBooks.length === 0 ? (
                <p className="text-sm text-gray-500">No similar books found.</p>
              ) : (
                <div className="space-y-5">
                  {similarBooks.map((similarBook) => (
                    <button key={similarBook._id} className="group flex w-full gap-3 rounded-xl p-1 text-left transition hover:bg-purple-50" onClick={() => navigate(`/book/${similarBook._id}`)}>
                      <BookCover
                  coverUrl={similarBook.coverImageUrl}
                  isbn={similarBook.isbn}
                  source={similarBook.source}
                  externalId={similarBook.externalId}
                  title={similarBook.title}
                  author={similarBook.author}
                  className="h-20 w-14 rounded-md shadow"
                />
                      <div className="min-w-0">
                        <h4 className="line-clamp-2 text-sm font-semibold text-gray-900 group-hover:text-purple-700">{similarBook.title}</h4>
                        <p className="mt-1 text-xs text-gray-500">{similarBook.author}</p>
                        <span className="mt-1 inline-flex items-center text-[11px] font-semibold text-emerald-600"><ShieldCheck className="mr-1 h-3 w-3" /> Catalogue match</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </DashboardShell>
  );
};

export default BookDetails;
