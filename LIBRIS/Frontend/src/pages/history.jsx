"use client"

import { useEffect, useState } from "react"
import { motion } from "framer-motion"
import Navbar from "../components/Navbar"
import { Calendar, Book, Clock, ArrowLeft, AlertCircle, BookOpen, CheckCircle } from "lucide-react"

const History = () => {
  const username = localStorage.getItem("username") || "User"
  const [books, setBooks] = useState({
    currentlyBorrowing: [],
    previouslyBorrowed: [],
  })

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString()
  }

  useEffect(() => {
    const fetchBooks = async () => {
      try {
        const token = localStorage.getItem("token") // Get token from localStorage

        const res = await fetch("http://localhost:5000/api/request/mybooks", {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`, // Pass token here
          },
        })

        if (!res.ok) {
          throw new Error("Failed to fetch books")
        }

        const data = await res.json()
        setBooks(data)
      } catch (err) {
        console.error(err)
        setError("Something went wrong while fetching your book history.")
      } finally {
        setLoading(false)
      }
    }

    fetchBooks()
  }, [])

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  }

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: {
        type: "spring",
        stiffness: 100,
      },
    },
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100">
      <Navbar username={username} />

      <div className="max-w-6xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-12"
        >
          <h1 className="text-4xl font-extrabold text-gray-800 mb-2">Your Library History</h1>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Track your current and previous book borrowings from our library
          </p>
        </motion.div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-12">
            <div className="w-16 h-16 border-4 border-t-purple-600 border-purple-200 rounded-full animate-spin"></div>
            <p className="mt-4 text-gray-600 font-medium">Loading your book history...</p>
          </div>
        ) : error ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-red-50 border-l-4 border-red-500 p-6 rounded-lg shadow-md"
          >
            <div className="flex items-center">
              <AlertCircle className="h-6 w-6 text-red-500 mr-3" />
              <p className="text-red-700 font-medium">{error}</p>
            </div>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 inline-flex items-center px-4 py-2 bg-red-100 text-red-700 rounded-md hover:bg-red-200 transition-colors"
            >
              <ArrowLeft className="h-4 w-4 mr-2" /> Try Again
            </button>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            {/* Currently Borrowing */}
            <motion.section initial="hidden" animate="visible" variants={containerVariants} className="col-span-1">
              <div className="flex items-center mb-6">
                <BookOpen className="h-7 w-7 text-purple-600 mr-3" />
                <h2 className="text-2xl font-bold text-purple-700">Currently Borrowing</h2>
              </div>

              {books.currentlyBorrowing.length === 0 ? (
                <motion.div
                  variants={itemVariants}
                  className="bg-white rounded-xl shadow-md p-6 border border-gray-100 text-center"
                >
                  <Book className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">You're not currently borrowing any books.</p>
                </motion.div>
              ) : (
                <div className="space-y-4">
                  {books.currentlyBorrowing.map((book, index) => (
                    <motion.div
                      key={book.bookId}
                      variants={itemVariants}
                      className="bg-white rounded-xl shadow-md overflow-hidden border border-purple-100 hover:shadow-lg transition-shadow duration-300"
                    >
                      <div className="p-5">
                        <h3 className="text-xl font-bold text-gray-800 mb-2">{book.title}</h3>
                        <div className="grid grid-cols-2 gap-3 mb-3">
                          <div className="flex items-center text-gray-600">
                            <Book className="h-4 w-4 mr-2 text-purple-500" />
                            <p className="text-sm">{book.author}</p>
                          </div>
                          <div className="flex items-center text-gray-600">
                            <BookOpen className="h-4 w-4 mr-2 text-purple-500" />
                            <p className="text-sm">{book.category}</p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-3 mt-4">
                          <div className="bg-purple-50 px-3 py-1.5 rounded-full flex items-center">
                            <Calendar className="h-4 w-4 text-purple-600 mr-1.5" />
                            <span className="text-xs font-medium text-purple-700">
                              Borrowed: {formatDate(book.borrowedAt)}
                            </span>
                          </div>
                          <div className="bg-red-50 px-3 py-1.5 rounded-full flex items-center">
                            <Clock className="h-4 w-4 text-red-600 mr-1.5" />
                            <span className="text-xs font-medium text-red-700">Due: {formatDate(book.dueDate)}</span>
                          </div>
                        </div>
                      </div>
                      <div className="bg-purple-50 px-5 py-3">
                        <p className="text-xs text-purple-700">
                          Please return this book by the due date to avoid fines.
                        </p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.section>

            {/* Previously Borrowed */}
            <motion.section initial="hidden" animate="visible" variants={containerVariants} className="col-span-1">
              <div className="flex items-center mb-6">
                <CheckCircle className="h-7 w-7 text-emerald-600 mr-3" />
                <h2 className="text-2xl font-bold text-emerald-700">Previously Borrowed</h2>
              </div>

              {books.previouslyBorrowed.length === 0 ? (
                <motion.div
                  variants={itemVariants}
                  className="bg-white rounded-xl shadow-md p-6 border border-gray-100 text-center"
                >
                  <Book className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">No previously borrowed books.</p>
                </motion.div>
              ) : (
                <div className="space-y-4">
                  {books.previouslyBorrowed.map((book) => (
                    <motion.div
                      key={book.bookId}
                      variants={itemVariants}
                      className="bg-white rounded-xl shadow-md overflow-hidden border border-emerald-100 hover:shadow-lg transition-shadow duration-300"
                    >
                      <div className="p-5">
                        <h3 className="text-xl font-bold text-gray-800 mb-2">{book.title}</h3>
                        <div className="grid grid-cols-2 gap-3 mb-3">
                          <div className="flex items-center text-gray-600">
                            <Book className="h-4 w-4 mr-2 text-emerald-500" />
                            <p className="text-sm">{book.author}</p>
                          </div>
                          <div className="flex items-center text-gray-600">
                            <BookOpen className="h-4 w-4 mr-2 text-emerald-500" />
                            <p className="text-sm">{book.category}</p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-3 mt-4">
                          <div className="bg-emerald-50 px-3 py-1.5 rounded-full flex items-center">
                            <Calendar className="h-4 w-4 text-emerald-600 mr-1.5" />
                            <span className="text-xs font-medium text-emerald-700">
                              Borrowed: {formatDate(book.borrowedAt)}
                            </span>
                          </div>
                          <div className="bg-emerald-50 px-3 py-1.5 rounded-full flex items-center">
                            <CheckCircle className="h-4 w-4 text-emerald-600 mr-1.5" />
                            <span className="text-xs font-medium text-emerald-700">
                              Returned: {formatDate(book.returnedAt)}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="bg-amber-50 px-5 py-3 flex items-center justify-between">
                        <p className="text-xs text-amber-700">Fine Paid</p>
                        <span className="font-bold text-amber-700">₹{book.finePaid}</span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.section>
          </div>
        )}
      </div>
    </div>
  )
}

export default History
