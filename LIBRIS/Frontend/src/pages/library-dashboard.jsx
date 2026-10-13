import { useState, useEffect } from "react"
import axios from "axios"
import {
  PlusCircle,
  BookOpen,
  LogOut,
  LayoutDashboard,
  CheckCircle,
  AlertTriangle,
  Trash2,
  Edit2,
  Repeat,
  ArrowDownCircle,
  BookOpenCheck,
  Library,
  ChevronRight,
  X,
  Search,
  BookCopy,
  User,
  Calendar,
  Clock,
  Menu,
  BookMarked,
} from "lucide-react"
import { useNavigate } from "react-router-dom"

const LibraryDashboard = () => {
  const [section, setSection] = useState("dashboard")
  const [books, setBooks] = useState([])
  const [libraryId, setLibraryId] = useState(null)
  const [borrowRequests, setBorrowRequests] = useState([])
  const [returnRequests, setReturnRequests] = useState([])
  const [formData, setFormData] = useState({
    title: "",
    author: "",
    isbn: "",
    category: "",
    description: "",
    summary: "",
    yearOfPublication: "",
    coverImageUrl: "",
    quantity: "",
  })
  const [alert, setAlert] = useState({ type: "", message: "" })
  const [editingBookId, setEditingBookId] = useState(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [isLoading, setIsLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    const assignedLibrary = localStorage.getItem("assignedLibrary")
    if (assignedLibrary) {
      setLibraryId(assignedLibrary)
    }
  }, [])

  const fetchBooks = async () => {
    setIsLoading(true)
    const token = localStorage.getItem("token")
    const id = localStorage.getItem("assignedLibrary")
    try {
      const response = await axios.get(`http://localhost:5001/api/books/library/${id}/books`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.data.success) {
        setBooks(response.data.books)
      } else {
        setAlert({ type: "error", message: "Failed to load books." })
      }
    } catch (err) {
      console.error("Error fetching library details:", err.message)
      setAlert({ type: "error", message: "Error fetching books." })
    } finally {
      setIsLoading(false)
    }
  }

  const fetchBorrowRequests = async () => {
    setIsLoading(true)
    const token = localStorage.getItem("token")

    try {
      const response = await axios.get("http://localhost:5001/api/request/getborrow", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      setBorrowRequests(response.data)
    } catch (err) {
      console.error("Error fetching borrow requests:", err.message)
    } finally {
      setIsLoading(false)
    }
  }

  const handleApprove = async (studentId, bookId) => {
    try {
      const token = localStorage.getItem("token");
      console.log("Approving borrow request for student:", studentId, "for book:", bookId);
      console.log("Token:", token);
  
      const res = await axios.post(
        "http://localhost:5001/api/request/approve-borrow",
        { studentId, bookId },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
  
      window.alert("✅ Borrow request approved successfully.");
      fetchBorrowRequests(); // refresh data
    } catch (err) {
      const errorMessage = err?.response?.data?.message;
  
      if (errorMessage === "Student cannot borrow more than 5 books") {
        window.alert("❌ Cannot approve request: Student is already borrowing 5 books.");
      } else if (errorMessage === "Student already borrowed this book") {
        window.alert("❌ Cannot approve request: Student already has this book.");
      } else if (errorMessage === "Book is not available") {
        window.alert("❌ Cannot approve request: Book is currently unavailable.");
      } else if (errorMessage === "You can only approve requests for your assigned library.") {
        window.alert("❌ Cannot approve request: Book is not from your assigned library.");
      } else {
        window.alert(errorMessage || "❌ Something went wrong while approving the request.");
      }
  
      console.error("Approval failed:", err);
    }
  };

  

  const fetchReturnRequests = async () => {
    setIsLoading(true)
    const token = localStorage.getItem("token")
    try {
      const response = await axios.get("http://localhost:5001/api/request/getreturn", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      setReturnRequests(response.data)
    } catch (err) {
      console.error("Error fetching return requests:", err.message)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchBooks()
  }, [])

  useEffect(() => {
    if (section === "borrowRequests") fetchBorrowRequests()
    if (section === "returnRequests") fetchReturnRequests()
  }, [section])

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!libraryId) {
      setAlert({ type: "error", message: "Library ID not found." })
      return
    }
    try {
      const token = localStorage.getItem("token")
      if (!token) {
        setAlert({ type: "error", message: "Unauthorized! Please login again." })
        return
      }

      const url = editingBookId
        ? `http://localhost:5001/api/books/update/${editingBookId}`
        : `http://localhost:5001/api/books/add-book/${libraryId}`

      const method = editingBookId ? "put" : "post"

      const response = await axios({
        method,
        url,
        data: formData,
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      })

      setAlert({ type: "success", message: response.data.message })
      fetchBooks()
      setFormData({
        title: "",
        author: "",
        isbn: "",
        category: "",
        description: "",
        summary: "",
        yearOfPublication: "",
        coverImageUrl: "",
        quantity: "",
      })
      setEditingBookId(null)
      setSection("manageBooks")
    } catch (error) {
      setAlert({
        type: "error",
        message: error.response?.data?.message || "Failed to save book",
      })
    }
  }

  const handleEdit = (book) => {
    setFormData(book)
    setEditingBookId(book._id)
    setSection("addBook")
  }

  const handleDelete = async (bookId) => {
    if (!window.confirm("Are you sure you want to delete this book?")) return
    try {
      const token = localStorage.getItem("token")
      await axios.delete(`http://localhost:5001/api/books/delete/${bookId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      setAlert({ type: "success", message: "Book deleted successfully." })
      fetchBooks()
    } catch (error) {
      setAlert({
        type: "error",
        message: error.response?.data?.message || "Failed to delete book",
      })
    }
  }

  const handleLogout = () => {
    localStorage.removeItem("token")
    localStorage.removeItem("assignedLibrary")
    navigate("/")
  }

  const filteredBooks = books.filter(
    (book) =>
      book.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      book.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
      book.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      book.isbn.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  const getBookCoverColor = (category) => {
    const colors = {
      Fiction: "from-blue-400 to-blue-600",
      "Self-Help": "from-green-400 to-green-600",
      Academic: "from-purple-400 to-purple-600",
      Biography: "from-yellow-400 to-yellow-600",
      History: "from-red-400 to-red-600",
      Science: "from-cyan-400 to-cyan-600",
      Philosophy: "from-indigo-400 to-indigo-600",
      Poetry: "from-pink-400 to-pink-600",
    }
    return colors[category] || "from-gray-400 to-gray-600"
  }

  // const formatDate = (dateString) => {
  //   const date = new Date(dateString)
  //   return new Intl.DateTimeFormat("en-US", {
  //     year: "numeric",
  //     month: "short",
  //     day: "numeric",
  //     hour: "2-digit",
  //     minute: "2-digit",
  //   }).format(date)
  // }

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen)
  }

  return (
    <div className="h-screen w-full flex bg-gray-50 overflow-hidden">
      {/* Mobile sidebar toggle */}
      <button
        onClick={toggleSidebar}
        className="lg:hidden fixed top-4 left-4 z-50 bg-white p-2 rounded-full shadow-lg text-gray-700 hover:bg-gray-100"
      >
        {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0 fixed lg:relative z-40 h-full transition-transform duration-300 ease-in-out w-72 bg-gradient-to-b from-blue-700 to-indigo-900 text-white shadow-xl`}
      >
        <div className="p-6">
          <div className="flex items-center space-x-3 mb-10">
            <div className="p-2 bg-white/20 rounded-lg">
              <Library className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-bold">Library Panel</h2>
          </div>

          <nav className="space-y-1">
            <NavItem
              icon={<LayoutDashboard className="w-5 h-5" />}
              label="Dashboard"
              active={section === "dashboard"}
              onClick={() => {
                setSection("dashboard")
                setSidebarOpen(false)
              }}
            />
            <NavItem
              icon={<PlusCircle className="w-5 h-5" />}
              label={editingBookId ? "Edit Book" : "Add Book"}
              active={section === "addBook"}
              onClick={() => {
                setSection("addBook")
                setSidebarOpen(false)
              }}
            />
            <NavItem
              icon={<BookOpen className="w-5 h-5" />}
              label="Manage Books"
              active={section === "manageBooks"}
              onClick={() => {
                setSection("manageBooks")
                setSidebarOpen(false)
              }}
            />
            <NavItem
              icon={<ArrowDownCircle className="w-5 h-5" />}
              label="Borrow Requests"
              active={section === "borrowRequests"}
              onClick={() => {
                setSection("borrowRequests")
                setSidebarOpen(false)
              }}
            />
            <NavItem
              icon={<Repeat className="w-5 h-5" />}
              label="Return Requests"
              active={section === "returnRequests"}
              onClick={() => {
                setSection("returnRequests")
                setSidebarOpen(false)
              }}
            />

            <div className="pt-6 mt-6 border-t border-white/10">
              <NavItem icon={<LogOut className="w-5 h-5" />} label="Logout" onClick={handleLogout} danger />
            </div>
          </nav>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-white shadow-sm z-30">
          <div className="px-6 py-4 flex items-center justify-between">
            <h1 className="text-xl font-semibold text-gray-800">
              {section === "dashboard" && "Dashboard Overview"}
              {section === "addBook" && (editingBookId ? "Edit Book" : "Add New Book")}
              {section === "manageBooks" && "Manage Books"}
              {section === "borrowRequests" && "Borrow Requests"}
              {section === "returnRequests" && "Return Requests"}
            </h1>

            {(section === "manageBooks" || section === "dashboard") && (
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Search books..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-64"
                />
              </div>
            )}
          </div>
        </header>

        {/* Alert message */}
        {alert.message && (
          <div
            className={`mx-6 mt-4 p-4 rounded-lg flex items-center justify-between ${
              alert.type === "success"
                ? "bg-green-50 text-green-800 border border-green-200"
                : "bg-red-50 text-red-800 border border-red-200"
            }`}
          >
            <div className="flex items-center">
              {alert.type === "success" ? (
                <CheckCircle className="w-5 h-5 mr-3 text-green-500" />
              ) : (
                <AlertTriangle className="w-5 h-5 mr-3 text-red-500" />
              )}
              <span>{alert.message}</span>
            </div>
            <button onClick={() => setAlert({ type: "", message: "" })} className="text-gray-500 hover:text-gray-700">
              <X className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* Main content area */}
        <main className="flex-1 overflow-y-auto p-6">
          {/* Dashboard Section */}
          {section === "dashboard" && (
            <div className="space-y-6">
              {/* Stats Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard
                  title="Total Books"
                  value={books.length}
                  icon={<BookOpen className="w-6 h-6 text-blue-500" />}
                  color="bg-blue-50 text-blue-700 border-blue-200"
                />
                <StatCard
                  title="Borrow Requests"
                  value={borrowRequests.length}
                  icon={<ArrowDownCircle className="w-6 h-6 text-purple-500" />}
                  color="bg-purple-50 text-purple-700 border-purple-200"
                />
                <StatCard
                  title="Return Requests"
                  value={returnRequests.length}
                  icon={<Repeat className="w-6 h-6 text-green-500" />}
                  color="bg-green-50 text-green-700 border-green-200"
                />
              </div>

              <h2 className="text-xl font-semibold text-gray-800 mt-8 mb-4">Recent Books</h2>

              {isLoading ? (
                <div className="flex justify-center items-center h-64">
                  <div className="loader"></div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {filteredBooks.slice(0, 8).map((book) => (
                    <BookCard
                      key={book._id}
                      book={book}
                      getBookCoverColor={getBookCoverColor}
                      onEdit={() => handleEdit(book)}
                      onDelete={() => handleDelete(book._id)}
                      showActions={false}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Add/Edit Book Section */}
          {section === "addBook" && (
            <div className="max-w-4xl mx-auto bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="bg-gradient-to-r from-blue-600 to-indigo-700 px-6 py-4">
                <h2 className="text-xl font-semibold text-white">
                  {editingBookId ? "Edit Book Details" : "Add New Book to Library"}
                </h2>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <FormField label="Title" name="title" value={formData.title} onChange={handleChange} required />
                    <FormField label="Author" name="author" value={formData.author} onChange={handleChange} required />
                    <FormField label="ISBN" name="isbn" value={formData.isbn} onChange={handleChange} required />
                    <FormField
                      label="Category"
                      name="category"
                      value={formData.category}
                      onChange={handleChange}
                      required
                    />
                    <FormField
                      label="Year of Publication"
                      name="yearOfPublication"
                      type="number"
                      value={formData.yearOfPublication}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="space-y-4">
                    <FormField
                      label="Cover Image URL"
                      name="coverImageUrl"
                      value={formData.coverImageUrl}
                      onChange={handleChange}
                    />
                    <FormField
                      label="Quantity"
                      name="quantity"
                      type="number"
                      value={formData.quantity}
                      onChange={handleChange}
                      required
                    />
                    <FormField
                      label="Description"
                      name="description"
                      value={formData.description}
                      onChange={handleChange}
                      multiline
                    />
                    <FormField
                      label="Summary"
                      name="summary"
                      value={formData.summary}
                      onChange={handleChange}
                      multiline
                    />
                  </div>
                </div>

                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setFormData({
                        title: "",
                        author: "",
                        isbn: "",
                        category: "",
                        description: "",
                        summary: "",
                        yearOfPublication: "",
                        coverImageUrl: "",
                        quantity: "",
                      })
                      setEditingBookId(null)
                      setSection("manageBooks")
                    }}
                    className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 bg-gradient-to-r from-blue-600 to-indigo-700 text-white rounded-lg hover:from-blue-700 hover:to-indigo-800 transition-colors shadow-sm"
                  >
                    {editingBookId ? "Update Book" : "Add Book"}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Manage Books Section */}
          {section === "manageBooks" && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-semibold text-gray-800">
                  {filteredBooks.length} {filteredBooks.length === 1 ? "Book" : "Books"} Available
                </h2>
                <button
                  onClick={() => setSection("addBook")}
                  className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
                >
                  <PlusCircle className="w-5 h-5" />
                  <span>Add New Book</span>
                </button>
              </div>

              {isLoading ? (
                <div className="flex justify-center items-center h-64">
                  <div className="loader"></div>
                </div>
              ) : filteredBooks.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {filteredBooks.map((book) => (
                    <BookCard
                      key={book._id}
                      book={book}
                      getBookCoverColor={getBookCoverColor}
                      onEdit={() => handleEdit(book)}
                      onDelete={() => handleDelete(book._id)}
                      showActions={true}
                    />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-64 bg-white rounded-xl shadow-sm p-8">
                  <BookOpenCheck className="w-16 h-16 text-gray-300 mb-4" />
                  <h3 className="text-xl font-medium text-gray-700 mb-2">No books found</h3>
                  <p className="text-gray-500 text-center max-w-md">
                    {searchQuery
                      ? `No books match your search for "${searchQuery}". Try a different search term.`
                      : "Your library doesn't have any books yet. Add your first book to get started."}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Borrow Requests Section */}
          {section === "borrowRequests" && (
            <div className="space-y-6">
              <h2 className="text-xl font-semibold text-gray-800">
                {borrowRequests.length} {borrowRequests.length === 1 ? "Request" : "Requests"} Pending
              </h2>

              {isLoading ? (
                <div className="flex justify-center items-center h-64">
                  <div className="loader"></div>
                </div>
              ) : borrowRequests.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {borrowRequests.map((req) => (
                    <RequestCard
                      key={req._id}
                      type="borrow"
                      studentId={req.studentId}
                      bookId={req.bookId}
                      onApprove={()=>handleApprove(req.studentId, req.bookId)}
                      studentName={req.studentName}
                      bookTitle={req.bookTitle}
                      date={req.createdAt}
                      // formatDate={formatDate}
                    />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-64 bg-white rounded-xl shadow-sm p-8">
                  <ArrowDownCircle className="w-16 h-16 text-gray-300 mb-4" />
                  <h3 className="text-xl font-medium text-gray-700 mb-2">No borrow requests</h3>
                  <p className="text-gray-500 text-center">
                    There are currently no pending borrow requests to process.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Return Requests Section */}
          {section === "returnRequests" && (
            <div className="space-y-6">
              <h2 className="text-xl font-semibold text-gray-800">
                {returnRequests.length} {returnRequests.length === 1 ? "Request" : "Requests"} Pending
              </h2>

              {isLoading ? (
                <div className="flex justify-center items-center h-64">
                  <div className="loader"></div>
                </div>
              ) : returnRequests.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {returnRequests.map((req) => (
                    <RequestCard
                      key={req._id}
                      type="return"
                      studentName={req.studentName}
                      bookTitle={req.bookTitle}
                      date={req.createdAt}
                      // formatDate={formatDate}
                    />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-64 bg-white rounded-xl shadow-sm p-8">
                  <Repeat className="w-16 h-16 text-gray-300 mb-4" />
                  <h3 className="text-xl font-medium text-gray-700 mb-2">No return requests</h3>
                  <p className="text-gray-500 text-center">
                    There are currently no pending return requests to process.
                  </p>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* CSS for animations and effects */}
      <style jsx>{`
        .loader {
          width: 48px;
          height: 48px;
          border: 5px solid #e0e0e0;
          border-bottom-color: #3b82f6;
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


const NavItem = ({ icon, label, active, onClick, danger = false }) => {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
        active
          ? "bg-white/10 text-white"
          : danger
            ? "text-red-300 hover:bg-white/5 hover:text-red-200"
            : "text-white/70 hover:bg-white/5 hover:text-white"
      }`}
    >
      {icon}
      <span>{label}</span>
      {active && <ChevronRight className="w-4 h-4 ml-auto" />}
    </button>
  )
}


const StatCard = ({ title, value, icon, color }) => {
  return (
    <div className={`p-6 rounded-xl border ${color} flex items-center space-x-4`}>
      <div className="p-3 bg-white rounded-lg shadow-sm">{icon}</div>
      <div>
        <h3 className="text-lg font-semibold">{title}</h3>
        <p className="text-2xl font-bold">{value}</p>
      </div>
    </div>
  )
}


const BookCard = ({ book, getBookCoverColor, onEdit, onDelete, showActions }) => {
  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden hover:shadow-md transition-shadow border border-gray-100 flex flex-col h-full">
      <div className="relative pt-[120%]">
        {/* Book cover */}
        {book.coverImageUrl ? (
          <img
            src={book.coverImageUrl || "/placeholder.svg"}
            alt={book.title}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div
            className={`absolute inset-0 w-full h-full bg-gradient-to-br ${getBookCoverColor(
              book.category,
            )} flex items-center justify-center p-4`}
          >
            <div className="text-white text-center">
              <BookMarked className="w-12 h-12 mx-auto mb-2 opacity-80" />
              <h3 className="text-lg font-bold line-clamp-3">{book.title}</h3>
              <p className="text-sm opacity-80 mt-1">{book.author}</p>
            </div>
          </div>
        )}

        {/* Category badge */}
        <div className="absolute top-2 right-2">
          <span className="px-2 py-1 bg-black/50 text-white text-xs rounded-md backdrop-blur-sm">{book.category}</span>
        </div>

        {/* Actions */}
        {showActions && (
          <div className="absolute top-2 left-2 flex space-x-1">
            <button
              onClick={(e) => {
                e.stopPropagation()
                onEdit()
              }}
              className="p-1.5 bg-white/90 hover:bg-white text-blue-600 rounded-md shadow-sm backdrop-blur-sm transition-colors"
            >
              <Edit2 className="w-4 h-4" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation()
                onDelete()
              }}
              className="p-1.5 bg-white/90 hover:bg-white text-red-600 rounded-md shadow-sm backdrop-blur-sm transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <h3 className="font-semibold text-gray-800 line-clamp-1">{book.title}</h3>
        <p className="text-sm text-gray-600 mb-2">{book.author}</p>

        <div className="mt-auto pt-3 grid grid-cols-2 gap-2 text-xs text-gray-500">
          <div className="flex items-center">
            <BookCopy className="w-3.5 h-3.5 mr-1 text-gray-400" />
            <span>{book.quantity} copies</span>
          </div>
          <div className="flex items-center">
            <Calendar className="w-3.5 h-3.5 mr-1 text-gray-400" />
            <span>{book.yearOfPublication}</span>
          </div>
        </div>
      </div>
    </div>
  )
}


const RequestCard = ({ type, studentName, bookTitle, date, formatDate,onApprove }) => {
  return (
    <div
      className={`bg-white rounded-xl shadow-sm overflow-hidden border-l-4 ${type === "borrow" ? "border-l-purple-500" : "border-l-green-500"}`}
    >
      <div className="p-5">
        <div className="flex items-start justify-between">
          <div className="flex items-center">
            {type === "borrow" ? (
              <ArrowDownCircle className="w-10 h-10 text-purple-500 mr-3" />
            ) : (
              <Repeat className="w-10 h-10 text-green-500 mr-3" />
            )}
            <div>
              <h3 className="font-semibold text-gray-800">{type === "borrow" ? "Borrow" : "Return"} Request</h3>
              
            </div>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          <div className="flex items-center">
            <User className="w-5 h-5 text-gray-400 mr-2" />
            <span className="text-gray-700">{studentName}</span>
          </div>
          <div className="flex items-center">
            <BookOpen className="w-5 h-5 text-gray-400 mr-2" />
            <span className="text-gray-700 font-medium">{bookTitle}</span>
          </div>
          <div className="flex items-center">
            <Clock className="w-5 h-5 text-gray-400 mr-2" />
            <span className="text-gray-700">{new Date(date).toLocaleString()}</span>
          </div>
        </div>

        <div className="mt-4 flex space-x-2">
          <button onClick={onApprove}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium ${type === "borrow" ? "bg-purple-50 text-purple-700 hover:bg-purple-100" : "bg-green-50 text-green-700 hover:bg-green-100"} transition-colors`}
          >
            Approve
          </button>
          <button className="px-3 py-1.5 bg-gray-50 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-100 transition-colors">
            Reject
          </button>
        </div>
      </div>
    </div>
  ) 
}


const FormField = ({ label, name, value, onChange, type = "text", required = false, multiline = false }) => {
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium text-gray-700 mb-1">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {multiline ? (
        <textarea
          id={name}
          name={name}
          value={value}
          onChange={onChange}
          required={required}
          rows={3}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
      ) : (
        <input
          type={type}
          id={name}
          name={name}
          value={value}
          onChange={onChange}
          required={required}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
      )}
    </div>
  )
}
export default LibraryDashboard
