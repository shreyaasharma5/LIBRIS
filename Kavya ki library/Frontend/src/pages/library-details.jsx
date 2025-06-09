"use client"

import { useEffect, useState } from "react"
import { useParams, Link } from "react-router-dom"
import axios from "axios"
import { SlidersHorizontal, X, Search, BookOpen, Sparkles } from "lucide-react"
import Navbar from "../components/Navbar"

const LibraryDetails = () => {
  const { id } = useParams()
  const [books, setBooks] = useState([])
  const [filteredBooks, setFilteredBooks] = useState([])
  const [searchQuery, setSearchQuery] = useState("")
  const [error, setError] = useState(null)
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [selectedGenre, setSelectedGenre] = useState("All")
  const [isLoading, setIsLoading] = useState(true)
  const username = localStorage.getItem("username") || "User"

  useEffect(() => {
    const fetchLibraryDetails = async () => {
      setIsLoading(true)
      const token = localStorage.getItem("token")

      try {
        const response = await axios.get(`http://localhost:5000/api/books/library/${id}/books`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        if (response.data.success) {
          setBooks(response.data.books)
          setFilteredBooks(response.data.books)
        } else {
          setError("Failed to load book details. Please try again.")
        }
      } catch (err) {
        console.error("Error fetching library details:", err.message)
        setError("Error fetching library details. Please try again later.")
      } finally {
        setIsLoading(false)
      }
    }

    fetchLibraryDetails()
  }, [id])

  // 🔍 Handle Search
  const handleSearch = (e) => {
    const query = e.target.value.toLowerCase()
    setSearchQuery(query)
    applyFilters(query, selectedGenre)
  }

  // 🎯 Handle Genre Selection
  const handleGenreSelect = (genre) => {
    setSelectedGenre(genre)
    setIsFilterOpen(false)
    applyFilters(searchQuery, genre)
  }

  // 🚀 Apply Filters (Search + Genre)
  const applyFilters = (query, genre) => {
    let filtered = books.filter(
      (book) =>
        book.title?.toLowerCase().includes(query) ||
        book.author?.toLowerCase().includes(query) ||
        book.category?.toLowerCase().includes(query),
    )

    if (genre !== "All") {
      filtered = filtered.filter((book) => book.category === genre)
    }

    setFilteredBooks(filtered)
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-50 flex items-center justify-center">
        <div className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full">
          <div className="text-red-500 text-center font-medium text-lg">{error}</div>
          <button
            onClick={() => window.history.back()}
            className="mt-4 w-full py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-all"
          >
            Go Back
          </button>
        </div>
      </div>
    )
  }

  const genres = ["All", "Fiction", "Self-Help", "Academic", "Biography"]

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-50">
      <Navbar username={username} />

      {/* Decorative Elements */}
      <div className="absolute top-20 left-10 w-32 h-32 bg-pink-300 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-blob"></div>
      <div className="absolute top-40 right-10 w-32 h-32 bg-yellow-300 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-blob animation-delay-2000"></div>
      <div className="absolute bottom-40 left-1/3 w-32 h-32 bg-purple-300 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-blob animation-delay-4000"></div>

      <div className="max-w-7xl mx-auto px-4 py-8 relative z-10">
        <div className="flex items-center justify-center mb-8">
          <div className="relative">
            <h1 className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-indigo-600">
              DIGI LIBRARY
            </h1>
            <div className="absolute -top-6 -right-6">
              <Sparkles className="w-8 h-8 text-yellow-400" />
            </div>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="max-w-3xl mx-auto mb-12 relative">
          <div className="bg-white p-2 rounded-full shadow-lg flex items-center">
            <div className="bg-indigo-100 p-2 rounded-full ml-2">
              <Search className="w-5 h-5 text-indigo-600" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={handleSearch}
              placeholder="Search by title, author or category..."
              className="w-full px-4 py-3 bg-transparent focus:outline-none text-gray-700"
            />
            <div className="relative">
              <button
                onClick={() => setIsFilterOpen(!isFilterOpen)}
                className={`p-3 rounded-full flex items-center justify-center transition-all duration-300 ${
                  isFilterOpen ? "bg-indigo-600 text-white" : "bg-indigo-100 text-indigo-600"
                }`}
              >
                <SlidersHorizontal className="w-5 h-5" />
              </button>

              {/* Genre Filter Popup */}
              {isFilterOpen && (
                <div className="absolute top-full right-0 mt-2 bg-white rounded-2xl shadow-xl p-4 w-56 z-50 border border-indigo-100 animate-fade-in">
                  <div className="flex justify-between items-center mb-3">
                    <h2 className="text-lg font-semibold text-indigo-800">Filter by Genre</h2>
                    <button onClick={() => setIsFilterOpen(false)} className="text-gray-400 hover:text-gray-600">
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="space-y-2">
                    {genres.map((genre) => (
                      <button
                        key={genre}
                        onClick={() => handleGenreSelect(genre)}
                        className={`w-full px-4 py-2 rounded-xl transition-all duration-200 flex items-center ${
                          selectedGenre === genre
                            ? "bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-medium"
                            : "bg-indigo-50 hover:bg-indigo-100 text-gray-700"
                        }`}
                      >
                        {genre === selectedGenre && <div className="mr-2 w-2 h-2 rounded-full bg-white"></div>}
                        {genre}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Active Filter Tag */}
          {selectedGenre !== "All" && (
            <div className="mt-3 flex justify-center">
              <div className="bg-indigo-100 text-indigo-800 px-4 py-1 rounded-full text-sm font-medium flex items-center">
                {selectedGenre}
                <button onClick={() => handleGenreSelect("All")} className="ml-2 text-indigo-600 hover:text-indigo-800">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Loading State */}
        {isLoading ? (
          <div className="flex justify-center items-center h-64">
            <div className="loader"></div>
          </div>
        ) : (
          <>
            {/* Books Count */}
            <div className="text-center mb-8">
              <div className="inline-flex items-center px-4 py-2 bg-white/80 backdrop-blur-sm rounded-full shadow-sm">
                <BookOpen className="w-5 h-5 text-indigo-600 mr-2" />
                <span className="text-gray-700">
                  {filteredBooks.length} {filteredBooks.length === 1 ? "book" : "books"} available
                </span>
              </div>
            </div>

            {/* Books Grid */}
            {filteredBooks.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6 gap-y-10">
                {filteredBooks.map((book) => (
                  <Link key={book._id} to={`/book/${book._id}`} className="group">
                    <BookFrame
                      coverUrl={book.coverImageUrl || "https://placehold.co/300x450.png?text=No+Cover"}
                      title={book.title}
                      author={book.author}
                    />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-8 text-center max-w-md mx-auto">
                <div className="text-5xl mb-4">📚</div>
                <p className="text-gray-600 text-lg">No books match your search.</p>
                <button
                  onClick={() => {
                    setSearchQuery("")
                    setSelectedGenre("All")
                    setFilteredBooks(books)
                  }}
                  className="mt-4 px-6 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-all"
                >
                  Clear Filters
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* CSS for animations */}
      <style jsx>{`
        @keyframes blob {
          0% { transform: scale(1) translate(0px, 0px); }
          33% { transform: scale(1.1) translate(30px, -50px); }
          66% { transform: scale(0.9) translate(-20px, 20px); }
          100% { transform: scale(1) translate(0px, 0px); }
        }
        
        .animate-blob {
          animation: blob 7s infinite;
        }
        
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        
        .animation-delay-4000 {
          animation-delay: 4s;
        }
        
        .animate-fade-in {
          animation: fadeIn 0.3s ease-out;
        }
        
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        .loader {
          width: 48px;
          height: 48px;
          border: 5px solid #e0e0e0;
          border-bottom-color: #6366f1;
          border-radius: 50%;
          display: inline-block;
          box-sizing: border-box;
          animation: rotation 1s linear infinite;
        }

        @keyframes rotation {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}

const BookFrame = ({ coverUrl, title, author }) => {
  return (
    <div className="flex flex-col items-center">
      <div className="relative w-full aspect-[2/3] perspective">
        <div className="book-container w-full h-full transition-all duration-500 transform group-hover:rotate-y-10 group-hover:translate-y-[-10px]">
          {/* Book Cover */}
          <div className="absolute inset-0 rounded-lg overflow-hidden shadow-[0_20px_25px_-5px_rgba(0,0,0,0.1),0_10px_10px_-5px_rgba(0,0,0,0.04),0_0_0_1px_rgba(0,0,0,0.05),5px_5px_10px_rgba(0,0,0,0.1)]">
            <img src={coverUrl || "/placeholder.svg"} alt="Book Cover" className="w-full h-full object-cover" />

            {/* Shine effect */}
            <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/30 to-white/0 opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
          </div>

          {/* Book spine */}
          <div className="absolute top-0 bottom-0 left-0 w-[5px] bg-gradient-to-r from-black/20 to-transparent transform origin-left group-hover:skew-y-3"></div>
        </div>
      </div>

      {/* Book info (optional) */}
      {title && (
        <div className="mt-3 text-center">
          <h3 className="text-sm font-medium text-gray-800 line-clamp-1">{title}</h3>
          {author && <p className="text-xs text-gray-500 line-clamp-1">{author}</p>}
        </div>
      )}

      <style jsx>{`
        .perspective {
          perspective: 1000px;
        }
        
        .rotate-y-10 {
          transform: rotateY(10deg);
        }
      `}</style>
    </div>
  )
}

export default LibraryDetails
