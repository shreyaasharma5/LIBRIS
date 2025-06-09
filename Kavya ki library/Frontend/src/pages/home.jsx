import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { Search, X, Library, MapPin, Phone, BookOpen } from "lucide-react";
import Navbar from "../components/Navbar";

function Home() {
  const username = localStorage.getItem("username") || "User";
  const [libraries, setLibraries] = useState([]);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchLibraries = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        setError("Unauthorized! Please login again.");
        return;
      }

      try {
        const response = await axios.get("http://localhost:5000/api/libraries", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setLibraries(response.data.libraries);
      } catch (err) {
        console.error("Error fetching libraries:", err.message);
        setError("Error fetching libraries. Please try again later.");
      }
    };

    fetchLibraries();
  }, []);

  const handleCardClick = (libraryId) => {
    console.log("Library ID:", libraryId);
    navigate(`/library/${libraryId}`);
  };

  const openSearch = () => setIsSearchOpen(true);
  const closeSearch = () => {
    setIsSearchOpen(false);
    setSearchQuery("");
    setSearchResults([]);
  };

  const handleGlobalSearch = async (e) => {
    setSearchQuery(e.target.value);
    const query = e.target.value.trim();

    if (!query) {
      setSearchResults([]);
      return;
    }

    setLoading(true);
    const token = localStorage.getItem("token");

    try {
      const response = await axios.get(`http://localhost:5000/api/books/search/global?query=${query}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setSearchResults(response.data.books);
    } catch (err) {
      console.error("Error searching books:", err.message);
      setSearchResults([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50">
      <Navbar username={username} />

      <div className="container mx-auto px-4 py-12">
        {/* Hero Section */}
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-600 to-pink-600 mb-6">
            Welcome to DIGI-LIBRARY!
          </h1>
          <p className="text-gray-600 text-xl mb-8 max-w-2xl mx-auto">
            Your gateway to endless knowledge and literary adventures
          </p>

          {error && (
            <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-8 rounded-lg">
              {error}
            </div>
          )}

          {/* Search Button */}
          <button
            onClick={openSearch}
            className="group relative inline-flex items-center px-8 py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-full overflow-hidden shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105"
          >
            <span className="absolute inset-0 bg-white/20 group-hover:bg-white/30 transition-all duration-300"></span>
            <Search className="w-6 h-6 mr-3 animate-pulse" />
            <span className="relative">Explore Our Collection</span>
          </button>
        </div>

        {/* Library Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {libraries.map((library) => (
            <div
              key={library._id}
              onClick={() => handleCardClick(library._id)}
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

      {/* Search Modal */}
      {isSearchOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xl flex items-center justify-center z-50 p-4">
          <div className="w-full max-w-4xl bg-white rounded-3xl shadow-2xl overflow-hidden">
            {/* Close Button */}
            <button
              onClick={closeSearch}
              className="absolute top-8 right-8 text-white hover:text-pink-200 transition-colors"
            >
              <X className="w-8 h-8" />
            </button>

            {/* Search Input */}
            <div className="p-8 bg-gradient-to-r from-purple-600 to-pink-600">
              <div className="flex items-center bg-white/90 rounded-xl px-6 py-4 shadow-inner">
                <Search className="w-6 h-6 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={handleGlobalSearch}
                  placeholder="Search books across all libraries..."
                  className="flex-1 ml-4 bg-transparent outline-none text-lg text-gray-700 placeholder-gray-400"
                />
              </div>
            </div>

            {/* Results Container */}
            <div className="max-h-[60vh] overflow-y-auto p-6">
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-12 w-12 border-4 border-purple-500 border-t-transparent"></div>
                </div>
              ) : searchResults.length > 0 ? (
                <div className="space-y-4">
                  {searchResults.map((book) => (
                    <div
                      key={book._id}
                      onClick={() => navigate(`/book/${book._id}`)}
                      className="flex items-start p-4 hover:bg-purple-50 rounded-xl transition-colors cursor-pointer group"
                    >
                      <img
                        src={book.coverImageUrl || "https://placehold.co/100x150?text=No+Cover"}
                        alt={book.title}
                        className="w-24 h-36 object-cover rounded-lg shadow-md group-hover:shadow-xl transition-shadow"
                      />
                      <div className="ml-6 flex-1">
                        <h3 className="text-xl font-bold text-gray-800 group-hover:text-purple-600 transition-colors">
                          {book.title}
                        </h3>
                        <div className="mt-2 space-y-1">
                          <p className="flex items-center text-gray-600">
                            <BookOpen className="w-4 h-4 mr-2 text-pink-500" />
                            {book.author}
                          </p>
                          <p className="flex items-center text-gray-500 text-sm">
                            <Library className="w-4 h-4 mr-2 text-purple-500" />
                            {book.library ? book.library.name : "Unknown Library"}
                          </p>
                          <p className="inline-flex items-center px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium mt-2">
                            {book.copiesAvailable} Copies Available
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-gray-500">
                  <BookOpen className="w-16 h-16 mx-auto mb-4 text-gray-400" />
                  <p className="text-lg">No books found matching your search.</p>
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