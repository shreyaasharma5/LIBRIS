import React, { useEffect, useRef, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {
  Search,
  X,
  Heart,
  Library,
  MapPin,
  Phone,
  BookOpen,
  ExternalLink,
  Globe,
  Sparkles,
} from "lucide-react";
import Navbar from "../components/Navbar";

const API = "http://localhost:5000";

function Home() {
  const username = localStorage.getItem("username") || "User";

  const [libraries, setLibraries] = useState([]);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState("");

  const debounceRef = useRef(null);

  useEffect(() => {
    const fetchLibraries = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        setError("Unauthorized! Please login again.");
        return;
      }

      try {
        const response = await axios.get(`${API}/api/libraries`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        setLibraries(response.data.libraries || []);
      } catch (err) {
        console.error("Error fetching libraries:", err);
        setError("Error fetching libraries. Please try again later.");
      }
    };

    fetchLibraries();
  }, []);

  const searchBooks = async (query) => {
    const cleanQuery = query.trim();

    if (!cleanQuery) {
      setSearchResults([]);
      setSearchError("");
      setLoading(false);
      return;
    }

    setLoading(true);
    setSearchError("");

    try {
      const token = localStorage.getItem("token");

      const response = await axios.get(
        `${API}/api/books/search/global`,
        {
          params: {
            query: cleanQuery,
          },
          headers: token
            ? {
                Authorization: `Bearer ${token}`,
              }
            : {},
        }
      );

      /*
       * IMPORTANT:
       * Backend globalSearch returns the books inside `results`,
       * not `books`.
       *
       * Keep `books` as a fallback so this remains compatible
       * if the response format is changed later.
       */
      const results =
        response.data.results ??
        response.data.books ??
        [];

      setSearchResults(Array.isArray(results) ? results : []);
    } catch (err) {
      console.error("Book search failed:", err);

      setSearchResults([]);

      setSearchError(
        err.response?.data?.message ||
          "Book search is temporarily unavailable. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGlobalSearch = (e) => {
    const value = e.target.value;

    setSearchQuery(value);

    clearTimeout(debounceRef.current);

    if (!value.trim()) {
      setSearchResults([]);
      setSearchError("");
      setLoading(false);
      return;
    }

    debounceRef.current = setTimeout(() => {
      searchBooks(value);
    }, 450);
  };

  const openSearch = () => {
    setIsSearchOpen(true);
    setSearchQuery("");
    setSearchResults([]);
    setSearchError("");
  };

  const closeSearch = () => {
    setIsSearchOpen(false);
    setSearchQuery("");
    setSearchResults([]);
    setSearchError("");

    clearTimeout(debounceRef.current);
  };

  const addToWishlist = async (book) => {
    const token = localStorage.getItem("token");

    if (!token) {
      alert("Please login first.");
      return;
    }

    try {
      if (book.source === "local") {
        await axios.post(
          `${API}/api/wishlist/add`,
          {
            bookId: book._id,
          },
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );
      } else {
        await axios.post(
          `${API}/api/wishlist/add`,
          {
            externalBook: {
              externalId: String(book._id),
              source: book.source,
              title: book.title,
              author: book.author,
              isbn: book.isbn || "",
              description: book.description || "",
              yearOfPublication:
                book.yearOfPublication || null,
              coverImageUrl:
                book.coverImageUrl || "",
              readUrl: book.readUrl || "",
              infoUrl: book.infoUrl || "",
            },
          },
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );
      }

      alert("❤️ Book added to your wishlist!");
    } catch (err) {
      console.error("Wishlist error:", err);

      alert(
        err.response?.data?.message ||
          "Could not add this book to wishlist."
      );
    }
  };

  const openBook = (book) => {
    if (book.source === "local") {
      navigate(`/book/${book._id}`);
      return;
    }

    const target = book.readUrl || book.infoUrl;

    if (target) {
      window.open(
        target,
        "_blank",
        "noopener,noreferrer"
      );
    }
  };

  const handleCardClick = (libraryId) => {
    navigate(`/library/${libraryId}`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50">
      <Navbar username={username} />

      <div className="container mx-auto px-4 py-12">
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-600 to-pink-600 mb-6">
            Welcome to LIBRIS!
          </h1>

          <p className="text-gray-600 text-xl mb-8 max-w-2xl mx-auto">
            Your gateway to endless knowledge and literary adventures
          </p>

          {error && (
            <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-8 rounded-lg">
              {error}
            </div>
          )}

          <button
            onClick={openSearch}
            className="group relative inline-flex items-center px-8 py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-full overflow-hidden shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105"
          >
            <span className="absolute inset-0 bg-white/20 group-hover:bg-white/30 transition-all duration-300" />

            <Search className="w-6 h-6 mr-3" />

            <span className="relative">
              Explore Our Collection
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {libraries.map((library) => (
            <div
              key={library._id}
              onClick={() =>
                handleCardClick(library._id)
              }
              className="group bg-white backdrop-blur-lg bg-opacity-70 p-8 rounded-2xl shadow-lg hover:shadow-2xl transform hover:-translate-y-2 transition-all duration-300 cursor-pointer border border-transparent hover:border-purple-100"
            >
              <div className="flex items-center mb-4">
                <div className="p-3 bg-gradient-to-br from-purple-100 to-pink-100 rounded-xl">
                  <Library className="w-8 h-8 text-purple-600" />
                </div>

                <h2 className="text-2xl font-bold ml-4 text-gray-800 group-hover:text-purple-600 transition-colors">
                  {library.name}
                </h2>
              </div>

              <div className="space-y-3">
                <div className="flex items-center text-gray-600">
                  <MapPin className="w-5 h-5 mr-2 text-pink-500" />
                  <span>{library.location}</span>
                </div>

                <div className="flex items-center text-gray-600">
                  <Phone className="w-5 h-5 mr-2 text-purple-500" />
                  <span>{library.contactNumber}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {isSearchOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xl flex items-center justify-center z-50 p-4">
          <div className="relative w-full max-w-5xl bg-white rounded-3xl shadow-2xl overflow-hidden">
            <button
              onClick={closeSearch}
              className="absolute top-5 right-5 z-20 p-2 rounded-full bg-white/20 text-white hover:bg-white/30 transition-colors"
              aria-label="Close search"
            >
              <X className="w-7 h-7" />
            </button>

            <div className="p-8 bg-gradient-to-r from-purple-600 to-pink-600">
              <div className="flex items-center bg-white/95 rounded-2xl px-6 py-4 shadow-inner pr-16">
                <Search className="w-6 h-6 text-gray-400 flex-shrink-0" />

                <input
                  autoFocus
                  type="text"
                  value={searchQuery}
                  onChange={handleGlobalSearch}
                  placeholder="Search any book, author, ISBN or subject..."
                  className="flex-1 ml-4 bg-transparent outline-none text-lg text-gray-700 placeholder-gray-400"
                />
              </div>

              <div className="flex items-center gap-2 text-white/80 text-sm mt-3">
                <Sparkles className="w-4 h-4" />

                <span>
                  Search LIBRIS + Open Library + Google Books
                </span>
              </div>
            </div>

            <div className="max-h-[65vh] overflow-y-auto p-6">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-16">
                  <div className="animate-spin rounded-full h-12 w-12 border-4 border-purple-500 border-t-transparent" />

                  <p className="mt-4 text-gray-500">
                    Finding books...
                  </p>
                </div>
              ) : searchError ? (
                <div className="text-center py-14">
                  <BookOpen className="w-14 h-14 mx-auto mb-4 text-red-300" />

                  <p className="text-lg font-medium text-gray-700">
                    {searchError}
                  </p>
                </div>
              ) : !searchQuery.trim() ? (
                <div className="text-center py-14">
                  <div className="w-20 h-20 mx-auto mb-5 rounded-3xl bg-gradient-to-br from-purple-100 to-pink-100 flex items-center justify-center">
                    <Search className="w-9 h-9 text-purple-600" />
                  </div>

                  <h3 className="text-xl font-bold text-gray-800">
                    Find your next book
                  </h3>

                  <p className="text-gray-500 mt-2">
                    Search by title, author, ISBN or subject.
                  </p>
                </div>
              ) : searchResults.length > 0 ? (
                <div className="space-y-4">
                  {searchResults.map((book, index) => (
                    <div
                      key={
                        book._id ||
                        `${book.source}-${book.title}-${book.author}-${index}`
                      }
                      className="flex flex-col sm:flex-row gap-5 p-4 rounded-2xl border border-gray-100 hover:border-purple-200 hover:bg-purple-50/60 transition-all group"
                    >
                      <img
                        src={
                          book.coverImageUrl ||
                          "https://placehold.co/120x180?text=No+Cover"
                        }
                        alt={book.title}
                        className="w-24 h-36 object-cover rounded-xl shadow-md flex-shrink-0"
                      />

                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap gap-2 mb-2">
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                              book.source === "local"
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-purple-100 text-purple-700"
                            }`}
                          >
                            {book.source === "local" ? (
                              <>
                                <Library className="w-3.5 h-3.5 mr-1" />
                                In LIBRIS
                              </>
                            ) : (
                              <>
                                <Globe className="w-3.5 h-3.5 mr-1" />
                                {book.source === "google"
                                  ? "Google Books"
                                  : "Open Library"}
                              </>
                            )}
                          </span>

                          {book.availability === "online" && (
                            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">
                              Online
                            </span>
                          )}
                        </div>

                        <h3 className="text-xl font-bold text-gray-800 group-hover:text-purple-700">
                          {book.title}
                        </h3>

                        <p className="flex items-center text-gray-600 mt-2">
                          <BookOpen className="w-4 h-4 mr-2 text-pink-500" />
                          {book.author}
                        </p>

                        {book.yearOfPublication && (
                          <p className="text-sm text-gray-500 mt-1">
                            Published {book.yearOfPublication}
                          </p>
                        )}

                        {book.source === "local" &&
                          book.library && (
                            <p className="text-sm text-gray-500 mt-2">
                              Library: {book.library.name}
                            </p>
                          )}

                        <div className="flex flex-wrap gap-3 mt-4">
                          <button
                            onClick={() =>
                              addToWishlist(book)
                            }
                            className="inline-flex items-center px-4 py-2 rounded-xl border border-pink-200 text-pink-600 font-semibold hover:bg-pink-50 transition-all"
                          >
                            <Heart className="w-4 h-4 mr-2" />
                            Wishlist
                          </button>

                          <button
                            onClick={() =>
                              openBook(book)
                            }
                            className="inline-flex items-center px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold hover:shadow-lg transition-all"
                          >
                            {book.source === "local" ? (
                              <>
                                <BookOpen className="w-4 h-4 mr-2" />
                                Open in LIBRIS
                              </>
                            ) : (
                              <>
                                <ExternalLink className="w-4 h-4 mr-2" />
                                {book.availability === "online"
                                  ? "Read Online"
                                  : "View Book"}
                              </>
                            )}
                          </button>

                          {book.source !== "local" &&
                            book.infoUrl && (
                              <a
                                href={book.infoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center px-4 py-2 rounded-xl border border-purple-200 text-purple-700 font-semibold hover:bg-purple-50"
                              >
                                <ExternalLink className="w-4 h-4 mr-2" />
                                Details
                              </a>
                            )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-14">
                  <BookOpen className="w-16 h-16 mx-auto mb-4 text-gray-300" />

                  <h3 className="text-xl font-semibold text-gray-700">
                    No results found
                  </h3>

                  <p className="text-gray-500 mt-2">
                    Try the title, author name, ISBN, or a shorter search.
                  </p>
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