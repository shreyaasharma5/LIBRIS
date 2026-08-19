import React, { useEffect, useRef, useState } from "react";
import axios from "axios";
import { Search, X, Heart, Library, MapPin, Phone, BookOpen, Sparkles, ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";

const API = "http://localhost:5000";

function Home() {
  const username = localStorage.getItem("username") || "User";
  const navigate = useNavigate();
  const [libraries, setLibraries] = useState([]);
  const [error, setError] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const debounceRef = useRef(null);
  const searchRequestRef = useRef(0);
  const abortControllerRef = useRef(null);

  useEffect(() => {
    const fetchLibraries = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        setError("Unauthorized! Please login again.");
        return;
      }
      try {
        const response = await axios.get(`${API}/api/libraries`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setLibraries(response.data?.libraries || []);
      } catch (err) {
        console.error("Error fetching libraries:", err);
        setError("Error fetching libraries. Please try again later.");
      }
    };
    fetchLibraries();
  }, []);

  const addToWishlist = async (book) => {
    if (book.source !== "local") {
      alert("This source is read directly on LIBRIS, but it is not part of your local wishlist catalog yet.");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      alert("Please login first.");
      return;
    }
    try {
      await axios.post(`${API}/api/wishlist/add`, { bookId: book._id }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      alert("❤️ Book added to your wishlist!");
    } catch (err) {
      alert(err.response?.data?.message || "Could not add this book to wishlist.");
    }
  };

  const openBook = (book) => {
    if (book.source === "gutenberg" && book.sourceId) {
      navigate(`/reader/gutenberg:${book.sourceId}`);
      return;
    }
    if (book.source === "local" && book._id) {
      navigate(`/book/${book._id}`);
    }
  };

  const searchBooks = async (query) => {
    const cleanQuery = query.trim();
    if (!cleanQuery) {
      searchRequestRef.current += 1;
      abortControllerRef.current?.abort();
      setSearchResults([]);
      setSearchError("");
      setLoading(false);
      return;
    }

    const requestId = ++searchRequestRef.current;
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    setLoading(true);
    setSearchError("");

    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(`${API}/api/books/search/global`, {
        params: { query: cleanQuery },
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        timeout: 20000,
        signal: controller.signal,
      });

      if (controller.signal.aborted || requestId !== searchRequestRef.current) return;

      const data = response.data || {};
      if (data.availabilityStatus === "unavailable" && data.searchedTitle) {
        setSearchResults([]);
        setSearchError("");
        setIsSearchOpen(false);
        navigate("/book-unavailable", {
          state: {
            query: cleanQuery,
            searchedTitle: data.searchedTitle,
            recommendations: data.recommendations || [],
          },
        });
        return;
      }

      const results = Array.isArray(data.books) ? data.books : [];
      setSearchResults(results);
      setSearchError(results.length ? "" : "No verified readable books found for this request.");
    } catch (err) {
      if (controller.signal.aborted || err?.name === "CanceledError" || err?.name === "AbortError" || err?.code === "ERR_CANCELED" || requestId !== searchRequestRef.current) return;
      console.error("Book search failed:", err);
      setSearchResults([]);
      setSearchError(err.response?.data?.message || "Book search is temporarily unavailable. Please try again.");
    } finally {
      if (requestId === searchRequestRef.current) setLoading(false);
    }
  };

  const handleGlobalSearch = (e) => {
    const value = e.target.value;
    setSearchQuery(value);
    clearTimeout(debounceRef.current);
    if (!value.trim()) {
      searchRequestRef.current += 1;
      abortControllerRef.current?.abort();
      setSearchResults([]);
      setSearchError("");
      setLoading(false);
      return;
    }
    debounceRef.current = setTimeout(() => searchBooks(value), 500);
  };

  const openSearch = () => {
    setIsSearchOpen(true);
    setSearchQuery("");
    setSearchResults([]);
    setSearchError("");
    setLoading(false);
  };

  const closeSearch = () => {
    setIsSearchOpen(false);
    setSearchQuery("");
    setSearchResults([]);
    setSearchError("");
    setLoading(false);
    clearTimeout(debounceRef.current);
    searchRequestRef.current += 1;
    abortControllerRef.current?.abort();
  };

  useEffect(() => () => {
    clearTimeout(debounceRef.current);
    searchRequestRef.current += 1;
    abortControllerRef.current?.abort();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50">
      <Navbar username={username} />

      <div className="container mx-auto px-4 py-12">
        <div className="mb-16 text-center">
          <h1 className="mb-6 bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-5xl font-bold text-transparent">Welcome to LIBRIS!</h1>
          <p className="mx-auto mb-8 max-w-2xl text-xl text-gray-600">Your gateway to endless knowledge and literary adventures</p>
          {error && <div className="mb-8 rounded-lg border-l-4 border-red-500 bg-red-100 p-4 text-red-700">{error}</div>}
          <button onClick={openSearch} className="group relative inline-flex items-center overflow-hidden rounded-full bg-gradient-to-r from-purple-600 to-pink-600 px-8 py-4 font-semibold text-white shadow-xl transition-all duration-300 hover:scale-105 hover:shadow-2xl">
            <span className="absolute inset-0 bg-white/20 transition-all duration-300 group-hover:bg-white/30" />
            <Search className="relative mr-3 h-6 w-6" />
            <span className="relative">Explore Our Collection</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
          {libraries.map((library) => (
            <div key={library._id} onClick={() => navigate(`/library/${library._id}`)} className="group cursor-pointer rounded-2xl border border-transparent bg-white bg-opacity-70 p-8 shadow-lg backdrop-blur-lg transition-all duration-300 hover:-translate-y-2 hover:border-purple-100 hover:shadow-2xl">
              <div className="mb-4 flex items-center">
                <div className="rounded-xl bg-gradient-to-br from-purple-100 to-pink-100 p-3"><Library className="h-8 w-8 text-purple-600" /></div>
                <h2 className="ml-4 text-2xl font-bold text-gray-800 transition-colors group-hover:text-purple-600">{library.name}</h2>
              </div>
              <div className="space-y-3">
                <div className="flex items-center text-gray-600"><MapPin className="mr-2 h-5 w-5 text-pink-500" /><span>{library.location}</span></div>
                <div className="flex items-center text-gray-600"><Phone className="mr-2 h-5 w-5 text-purple-500" /><span>{library.contactNumber}</span></div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {isSearchOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xl">
          <div className="relative w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-2xl">
            <button onClick={closeSearch} className="absolute right-5 top-5 z-20 rounded-full bg-white/20 p-2 text-white hover:bg-white/30" aria-label="Close search"><X className="h-7 w-7" /></button>

            <div className="bg-gradient-to-r from-purple-600 to-pink-600 p-8">
              <div className="flex items-center rounded-2xl bg-white/95 px-6 py-4 pr-16 shadow-inner">
                <Search className="h-6 w-6 flex-shrink-0 text-gray-400" />
                <input autoFocus type="text" value={searchQuery} onChange={handleGlobalSearch} placeholder="Search a book you want to read on LIBRIS..." className="ml-4 flex-1 bg-transparent text-lg text-gray-700 outline-none placeholder-gray-400" />
              </div>
              <div className="mt-3 flex items-center gap-2 text-sm text-white/90"><ShieldCheck className="h-4 w-4" /><span>Only books with verified readable full text are shown.</span></div>
            </div>

            <div className="max-h-[65vh] overflow-y-auto p-6">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-16"><div className="h-12 w-12 animate-spin rounded-full border-4 border-purple-500 border-t-transparent" /><p className="mt-4 text-gray-500">Checking LIBRIS and trusted full-text sources...</p></div>
              ) : searchError ? (
                <div className="py-14 text-center"><BookOpen className="mx-auto mb-4 h-14 w-14 text-gray-300" /><p className="text-lg font-medium text-gray-700">{searchError}</p><p className="mt-2 text-sm text-gray-500">Metadata alone never makes a book readable on LIBRIS.</p></div>
              ) : !searchQuery.trim() ? (
                <div className="py-14 text-center"><div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-purple-100 to-pink-100"><Search className="h-9 w-9 text-purple-600" /></div><h3 className="text-xl font-bold text-gray-800">Find a book you can actually read</h3><p className="mt-2 text-gray-500">Search by title, author, topic, genre, or reading goal.</p></div>
              ) : (
                <div className="space-y-4">
                  {searchResults.map((book, index) => (
                    <div key={book._id || `${book.title}-${index}`} className="group flex flex-col gap-5 rounded-2xl border border-gray-100 p-4 transition-all hover:border-purple-200 hover:bg-purple-50/60 sm:flex-row">
                      <img src={book.coverImageUrl || "https://placehold.co/120x180?text=No+Cover"} alt={book.title || "Book cover"} className="h-36 w-24 flex-shrink-0 rounded-xl object-cover shadow-md" onError={(e) => { if (!e.currentTarget.dataset.fallback) { e.currentTarget.dataset.fallback = "true"; e.currentTarget.src = "https://placehold.co/120x180?text=No+Cover"; } }} />
                      <div className="min-w-0 flex-1">
                        <div className="mb-2 flex flex-wrap gap-2">
                          <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700"><ShieldCheck className="mr-1 h-3.5 w-3.5" />Verified readable</span>
                          <span className="rounded-full bg-purple-100 px-2.5 py-1 text-xs font-semibold text-purple-700">{book.provider || "LIBRIS"}</span>
                        </div>
                        <h3 className="text-xl font-bold text-gray-800 group-hover:text-purple-700">{book.title || "Untitled"}</h3>
                        <p className="mt-2 flex items-center text-gray-600"><BookOpen className="mr-2 h-4 w-4 text-pink-500" />{book.author || "Unknown author"}</p>
                        {book.yearOfPublication && <p className="mt-1 text-sm text-gray-500">Published {book.yearOfPublication}</p>}
                        {book.library?.name && <p className="mt-2 text-sm text-gray-500">Collection: {book.library.name}</p>}
                        <div className="mt-4 flex flex-wrap gap-3">
                          {book.source === "local" && <button onClick={() => addToWishlist(book)} className="inline-flex items-center rounded-xl border border-pink-200 px-4 py-2 font-semibold text-pink-600 hover:bg-pink-50"><Heart className="mr-2 h-4 w-4" />Wishlist</button>}
                          <button onClick={() => openBook(book)} className="inline-flex items-center rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 px-4 py-2 font-semibold text-white hover:shadow-lg"><BookOpen className="mr-2 h-4 w-4" />Read Now on LIBRIS</button>
                        </div>
                      </div>
                    </div>
                  ))}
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
