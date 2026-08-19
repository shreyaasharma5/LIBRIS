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
  CheckCircle2,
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

  const username = localStorage.getItem("username") || "User"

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
      const response = await axios.get(`http://localhost:5000/api/books/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      setBook(response.data.book)
      setSimilarBooks(response.data.similarBooks || [])
    } catch {
      setError("Failed to load book details. Please try again.")
    }
  }

  const fetchWishlist = async () => {
    const token = localStorage.getItem("token")
    if (!token) return

    try {
      const response = await axios.get("http://localhost:5000/api/wishlist", {
        headers: { Authorization: `Bearer ${token}` },
      })

      const currentWishlist = response.data.wishlist || []
      setWishlist(currentWishlist)
      setIsInWishlist(currentWishlist.some((item) => String(item._id) === String(id)))
    } catch (err) {
      console.error("Error fetching wishlist:", err)
    }
  }

  const toggleWishlist = async () => {
    const token = localStorage.getItem("token")

    if (!token) {
      alert("Please log in to manage your wishlist.")
      return
    }

    try {
      if (isInWishlist) {
        await axios.delete(`http://localhost:5000/api/wishlist/remove/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        setIsInWishlist(false)
        alert("Book removed from wishlist.")
      } else {
        await axios.post("http://localhost:5000/api/wishlist/add", { bookId: id }, {
          headers: { Authorization: `Bearer ${token}` },
        })
        setIsInWishlist(true)
        alert("Book added to wishlist!")
      }

      fetchWishlist()
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update wishlist. Try again.")
    }
  }

  const handleBorrowRequest = async () => {
    const token = localStorage.getItem("token")

    if (!token || !userId) {
      alert("Please log in as a student to borrow books.")
      return
    }

    try {
      const response = await axios.post("http://localhost:5000/api/request/borrow", {
        userId,
        bookId: id,
      }, {
        headers: { Authorization: `Bearer ${token}` },
      })

      alert(response.data.message || "Borrow request sent successfully.")
    } catch (err) {
      alert(err.response?.data?.message || "Failed to send borrow request.")
    }
  }

  const handleReadBook = () => {
    if (!book?.platformReadable || !book?.readUrl) {
      alert("This book is not currently available for online reading on LIBRIS.")
      return
    }

    navigate(book.readUrl)
  }

  if (error) {
    return <div className="mt-8 text-center text-red-500">{error}</div>
  }

  if (!book) {
    return <div className="mt-8 text-center text-gray-500">Loading details...</div>
  }

  const isReadable = Boolean(book.platformReadable && book.readUrl)
  const isBorrowable = book.availability === "available" && book.quantity > 0

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50">
      <Navbar username={username} />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="relative lg:col-span-3">
            <div className="sticky top-24">
              <div className="group relative">
                <div className="absolute -inset-1 rounded-lg bg-gradient-to-r from-pink-600 to-purple-600 opacity-25 blur transition duration-1000 group-hover:opacity-75 group-hover:duration-200" />
                <div className="relative">
                  {book.coverImageUrl ? (
                    <img src={book.coverImageUrl} alt={book.title} className="aspect-[2/3] h-auto w-full rounded-lg object-cover shadow-xl" />
                  ) : (
                    <div className="flex aspect-[2/3] w-full items-center justify-center rounded-lg bg-gray-100 text-gray-400">No Cover</div>
                  )}
                </div>
              </div>

              <button
                onClick={toggleWishlist}
                className={`absolute right-4 top-4 rounded-full p-3 shadow-lg backdrop-blur-md transition-all duration-300 ${isInWishlist ? "bg-white text-white" : "bg-white/80 text-gray-700 hover:bg-pink-100"}`}
              >
                <Heart className={`h-6 w-6 transition-all duration-300 ${isInWishlist ? "fill-red-500 stroke-white" : "fill-none stroke-current"}`} />
              </button>
            </div>
          </div>

          <div className="space-y-6 lg:col-span-6">
            <div className="flex flex-wrap gap-2">
              <span className={`flex items-center rounded-full px-3 py-1 text-sm font-medium ${isReadable ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-600"}`}>
                {isReadable ? <CheckCircle2 className="mr-1 h-4 w-4" /> : <BookOpen className="mr-1 h-4 w-4" />}
                {isReadable ? "Available to Read" : "Currently unavailable"}
              </span>

              <span className="flex items-center rounded-full bg-purple-100 px-3 py-1 text-sm font-medium text-purple-700">
                <Bookmark className="mr-1 h-4 w-4" />
                {book.category}
              </span>

              {isReadable && (
                <span className="flex items-center rounded-full bg-blue-100 px-3 py-1 text-sm font-medium text-blue-700">
                  <BookOpen className="mr-1 h-4 w-4" />
                  Online reading
                </span>
              )}
            </div>

            <h1 className="bg-gradient-to-r from-pink-600 to-purple-600 bg-clip-text text-5xl font-extrabold text-transparent">{book.title}</h1>

            <p className="text-xl">By <span className="font-semibold text-gray-800">{book.author}</span></p>

            <div className="flex w-fit items-center gap-3 rounded-lg bg-yellow-50 p-3">
              <span className="flex items-center font-medium text-yellow-600">
                <Star className="mr-1 h-5 w-5 fill-yellow-500 stroke-yellow-500" />
                {(book.rating ?? 4.5).toFixed(1)}/5
              </span>
            </div>

            <div className="prose prose-lg max-w-none">
              <p className="leading-relaxed text-gray-700">{book.description || "No description available."}</p>
              <h3 className="mt-8 mb-4 text-2xl font-bold text-gray-900">Summary</h3>
              <p className="leading-relaxed text-gray-700">{book.summary || "No summary available."}</p>
            </div>

            <div className="mt-8 flex flex-wrap gap-4">
              <button
                onClick={handleBorrowRequest}
                disabled={!isBorrowable}
                className="flex items-center rounded-full bg-gradient-to-r from-pink-600 to-purple-600 px-8 py-3 font-medium text-white transition-all duration-300 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ShoppingCart className="mr-2 h-5 w-5" />
                Borrow Book
              </button>

              {isReadable && (
                <button onClick={handleReadBook} className="flex items-center rounded-full border-2 border-purple-200 bg-white px-8 py-3 font-medium text-gray-800 transition-all duration-300 hover:border-purple-400 hover:shadow-lg">
                  <BookOpen className="mr-2 h-5 w-5" />
                  Read Online
                </button>
              )}

              <button className="flex items-center rounded-full border-2 border-purple-200 bg-white px-8 py-3 font-medium text-gray-800 transition-all duration-300 hover:border-purple-400 hover:shadow-lg">
                <RefreshCw className="mr-2 h-5 w-5" />
                Return Book
              </button>
            </div>
          </div>

          <div className="lg:col-span-3">
            <div className="rounded-2xl border border-purple-100 bg-white/80 p-6 shadow-xl backdrop-blur-sm">
              <h3 className="mb-6 flex items-center text-2xl font-bold text-gray-800">
                <Clock className="mr-2 h-5 w-5 text-purple-600" />
                More like this
              </h3>

              {similarBooks.length === 0 ? (
                <p className="text-gray-500">No similar books found.</p>
              ) : (
                <div className="space-y-6">
                  {similarBooks.filter((similarBook) => similarBook.coverImageUrl).map((similarBook) => (
                    <div key={similarBook._id} className="group flex cursor-pointer gap-3 rounded-lg p-2 transition-all duration-300 hover:bg-purple-50" onClick={() => navigate(`/book/${similarBook._id}`)}>
                      <img src={similarBook.coverImageUrl} alt={similarBook.title} className="h-24 w-16 rounded-md object-cover shadow-md transition-all group-hover:shadow-lg" />
                      <div className="flex flex-col justify-center">
                        <h4 className="font-semibold text-gray-900 transition-colors group-hover:text-purple-700">{similarBook.title}</h4>
                        <p className="text-sm text-gray-600">{similarBook.author}</p>
                        <span className="mt-1 text-xs font-semibold text-emerald-600">✓ Read on LIBRIS</span>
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
