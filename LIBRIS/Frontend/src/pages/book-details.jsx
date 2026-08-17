import { useEffect, useState } from "react"
import { useParams, useNavigate } from "react-router-dom"
import axios from "axios"
import { jwtDecode } from "jwt-decode"
import {
  Heart,
  ShoppingCart,
  Star,
  RefreshCw,
  Bookmark,
  Clock,
  BookOpen,
} from "lucide-react"
import Navbar from "../components/Navbar"

const BookDetails = () => {
  const { id } = useParams()
  const navigate = useNavigate()

  const [book, setBook] = useState(null)
  const [similarBooks, setSimilarBooks] = useState([])
  const [error, setError] = useState(null)

  const [isInWishlist, setIsInWishlist] = useState(false)
  const [wishlist, setWishlist] = useState([])
  const [userId, setUserId] = useState(null)

  const username =
    localStorage.getItem("username") || "User"

  useEffect(() => {
    const token = localStorage.getItem("token")

    if (token) {
      try {
        const decoded = jwtDecode(token)
        setUserId(decoded.id || decoded._id)
      } catch {
        console.error("Invalid token")
      }
    }

    fetchBookDetails()
    fetchWishlist()
  }, [id])

  const fetchBookDetails = async () => {
    const token = localStorage.getItem("token")

    try {
      const response = await axios.get(
        `http://localhost:5000/api/books/${id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      setBook(response.data.book)
      setSimilarBooks(
        response.data.similarBooks || []
      )
    } catch {
      setError(
        "Failed to load book details. Please try again."
      )
    }
  }

  const fetchWishlist = async () => {
    const token = localStorage.getItem("token")

    if (!token) return

    try {
      const response = await axios.get(
        "http://localhost:5000/api/wishlist",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      const currentWishlist =
        response.data.wishlist || []

      setWishlist(currentWishlist)

      setIsInWishlist(
        currentWishlist.some(
          (item) =>
            String(item._id) === String(id)
        )
      )
    } catch (err) {
      console.error(
        "Error fetching wishlist:",
        err
      )
    }
  }

  const toggleWishlist = async () => {
    const token = localStorage.getItem("token")

    if (!token) {
      alert(
        "Please log in to manage your wishlist."
      )
      return
    }

    try {
      if (isInWishlist) {
        await axios.delete(
          `http://localhost:5000/api/wishlist/remove/${id}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        )

        setIsInWishlist(false)
        alert("Book removed from wishlist.")
      } else {
        await axios.post(
          "http://localhost:5000/api/wishlist/add",
          {
            bookId: id,
          },
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        )

        setIsInWishlist(true)
        alert("Book added to wishlist!")
      }

      fetchWishlist()
    } catch (err) {
      alert(
        err.response?.data?.message ||
          "Failed to update wishlist. Try again."
      )
    }
  }

  const handleBorrowRequest = async () => {
    const token = localStorage.getItem("token")

    if (!token || !userId) {
      alert(
        "Please log in as a student to borrow books."
      )
      return
    }

    try {
      const response = await axios.post(
        "http://localhost:5000/api/request/borrow",
        {
          userId,
          bookId: id,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      alert(
        response.data.message ||
          "Borrow request sent successfully."
      )
    } catch (err) {
      alert(
        err.response?.data?.message ||
          "Failed to send borrow request."
      )
    }
  }

  const handleReadBook = () => {
    if (!book?.readUrl) {
      alert(
        "This book is not currently available for online reading."
      )
      return
    }

    window.open(
      book.readUrl,
      "_blank",
      "noopener,noreferrer"
    )
  }

  if (error) {
    return (
      <div className="text-red-500 text-center mt-8">
        {error}
      </div>
    )
  }

  if (!book) {
    return (
      <div className="text-center text-gray-500 mt-8">
        Loading details...
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50">
      <Navbar username={username} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">

          {/* COVER */}
          <div className="lg:col-span-3 relative">
            <div className="sticky top-24">
              <div className="relative group">

                <div className="absolute -inset-1 bg-gradient-to-r from-pink-600 to-purple-600 rounded-lg blur opacity-25 group-hover:opacity-75 transition duration-1000 group-hover:duration-200" />

                <div className="relative">
                  {book.coverImageUrl ? (
                    <img
                      src={book.coverImageUrl}
                      alt={book.title}
                      className="w-full h-auto rounded-lg shadow-xl object-cover aspect-[2/3]"
                    />
                  ) : (
                    <div className="w-full aspect-[2/3] rounded-lg bg-gray-100 flex items-center justify-center text-gray-400">
                      No Cover
                    </div>
                  )}
                </div>
              </div>

              <button
                onClick={toggleWishlist}
                className={`absolute top-4 right-4 p-3 rounded-full shadow-lg backdrop-blur-md transition-all duration-300 ${
                  isInWishlist
                    ? "bg-white text-white"
                    : "bg-white/80 text-gray-700 hover:bg-pink-100"
                }`}
              >
                <Heart
                  className={`w-6 h-6 transition-all duration-300 ${
                    isInWishlist
                      ? "fill-red-500 stroke-white"
                      : "fill-none stroke-current"
                  }`}
                />
              </button>
            </div>
          </div>

          {/* DETAILS */}
          <div className="lg:col-span-6 space-y-6">

            <div className="flex flex-wrap gap-2">
              <span
                className={`px-3 py-1 text-sm font-medium rounded-full flex items-center ${
                  book.availability === "available" &&
                  book.quantity > 0
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                <BookOpen className="w-4 h-4 mr-1" />

                {book.availability === "available" &&
                book.quantity > 0
                  ? `${book.quantity} available`
                  : "Currently unavailable"}
              </span>

              <span className="px-3 py-1 bg-purple-100 text-purple-700 text-sm font-medium rounded-full flex items-center">
                <Bookmark className="w-4 h-4 mr-1" />
                {book.category}
              </span>

              {book.onlineAvailable && (
                <span className="px-3 py-1 bg-blue-100 text-blue-700 text-sm font-medium rounded-full flex items-center">
                  <BookOpen className="w-4 h-4 mr-1" />
                  Online reading
                </span>
              )}
            </div>

            <h1 className="text-5xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-pink-600 to-purple-600">
              {book.title}
            </h1>

            <p className="text-xl">
              By{" "}
              <span className="font-semibold text-gray-800">
                {book.author}
              </span>
            </p>

            <div className="flex items-center gap-3 bg-yellow-50 p-3 rounded-lg w-fit">
              <span className="text-yellow-600 flex items-center font-medium">
                <Star className="w-5 h-5 fill-yellow-500 stroke-yellow-500 mr-1" />

                {(book.rating ?? 4.5).toFixed(1)}/5
              </span>
            </div>

            <div className="prose prose-lg max-w-none">
              <p className="text-gray-700 leading-relaxed">
                {book.description ||
                  "No description available."}
              </p>

              <h3 className="text-2xl font-bold text-gray-900 mt-8 mb-4">
                Summary
              </h3>

              <p className="text-gray-700 leading-relaxed">
                {book.summary ||
                  "No summary available."}
              </p>
            </div>

            <div className="flex flex-wrap gap-4 mt-8">

              <button
                onClick={handleBorrowRequest}
                disabled={
                  book.availability !==
                    "available" ||
                  book.quantity <= 0
                }
                className="bg-gradient-to-r from-pink-600 to-purple-600 text-white px-8 py-3 rounded-full hover:shadow-lg transition-all duration-300 flex items-center font-medium disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ShoppingCart className="w-5 h-5 mr-2" />
                Borrow Book
              </button>

              {book.readUrl && (
                <button
                  onClick={handleReadBook}
                  className="bg-white border-2 border-purple-200 text-gray-800 px-8 py-3 rounded-full hover:border-purple-400 hover:shadow-lg transition-all duration-300 flex items-center font-medium"
                >
                  <BookOpen className="w-5 h-5 mr-2" />
                  Read Online
                </button>
              )}

              <button className="bg-white border-2 border-purple-200 text-gray-800 px-8 py-3 rounded-full hover:border-purple-400 hover:shadow-lg transition-all duration-300 flex items-center font-medium">
                <RefreshCw className="w-5 h-5 mr-2" />
                Return Book
              </button>
            </div>
          </div>

          {/* SIMILAR BOOKS */}
          <div className="lg:col-span-3">
            <div className="bg-white/80 backdrop-blur-sm p-6 rounded-2xl shadow-xl border border-purple-100">

              <h3 className="text-2xl font-bold mb-6 text-gray-800 flex items-center">
                <Clock className="w-5 h-5 mr-2 text-purple-600" />
                More like this
              </h3>

              {similarBooks.length === 0 ? (
                <p className="text-gray-500">
                  No similar books found.
                </p>
              ) : (
                <div className="space-y-6">
                  {similarBooks
                    .filter(
                      (similarBook) =>
                        similarBook.coverImageUrl
                    )
                    .map((similarBook) => (
                      <div
                        key={similarBook._id}
                        className="group flex gap-3 cursor-pointer hover:bg-purple-50 p-2 rounded-lg transition-all duration-300"
                        onClick={() =>
                          navigate(
                            `/book/${similarBook._id}`
                          )
                        }
                      >
                        <img
                          src={
                            similarBook.coverImageUrl
                          }
                          alt={similarBook.title}
                          className="w-16 h-24 object-cover rounded-md shadow-md group-hover:shadow-lg transition-all"
                        />

                        <div className="flex flex-col justify-center">
                          <h4 className="font-semibold text-gray-900 group-hover:text-purple-700 transition-colors">
                            {similarBook.title}
                          </h4>

                          <p className="text-sm text-gray-600">
                            {similarBook.author}
                          </p>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}

export default BookDetails