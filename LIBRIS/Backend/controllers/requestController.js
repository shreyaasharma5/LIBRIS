import User from "../models/user.js"
import Book from "../models/book.js";
import Library from "../models/library.js";

// ===============================
// STUDENT: Request to Borrow Book
// ===============================
export const requestBorrow = async (req, res) => {
  try {
    const { bookId } = req.body;
    const student = await User.findById(req.user._id);
    const book = await Book.findById(bookId);

    if (student.role !== 'student') {
      return res.status(403).json({ message: "Only students can request books." });
    }

    if (!book) return res.status(404).json({ message: "Book not found" });

    const alreadyRequested = student.pendingBorrowRequests.find(req => req.book.toString() === bookId);
    const alreadyBorrowed = student.currentlyBorrowedBooks.find(b => b.book.toString() === bookId);

    if (alreadyRequested || alreadyBorrowed) {
      return res.status(400).json({ message: "Already requested or borrowed this book" });
    }

    student.pendingBorrowRequests.push({ book: book._id });
    await student.save();

    res.status(200).json({ message: "Borrow request sent successfully." });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

// ===============================
// LIBRARIAN: Get Borrow Requests
// ===============================
export const getBorrowRequestsForLibrarian = async (req, res) => {
  try {
    const librarian = await User.findById(req.user._id);

    if (librarian.role !== 'librarian') {
      return res.status(403).json({ message: "Access denied" });
    }

    const users = await User.find({
      'pendingBorrowRequests.book': { $exists: true }
    }).populate('pendingBorrowRequests.book');

    const relevantRequests = users.flatMap(user =>
      user.pendingBorrowRequests
        .filter(req => req.book && req.book.library.toString() === librarian.assignedLibrary.toString())
        .map(req => ({
          studentId: user._id,
          studentName: user.name,
          bookTitle: req.book.title,
          bookId: req.book._id,
          requestedAt: req.requestedAt
        }))
    );

    res.status(200).json(relevantRequests);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

// ================================
// LIBRARIAN: Approve Borrow Request
// ================================
export const approveBorrowRequest = async (req, res) => {
  try {
    const { studentId, bookId } = req.body;

    const librarian = await User.findById(req.user._id);
    if (librarian.role !== 'librarian') {
      return res.status(403).json({ message: "Only librarians can approve requests." });
    }

    const student = await User.findById(studentId);
    const book = await Book.findById(bookId);

    if (!student || !book) {
      return res.status(404).json({ message: "Student or Book not found" });
    }

    // Ensure librarian is only approving requests from their assigned library
    if (!librarian.assignedLibrary.equals(book.library)) {
      return res.status(403).json({ message: "You can only approve requests for your assigned library." });
    }

    // Check if the book is available
    if (book.quantity <= 0 || book.availability === 'outOfStock') {
      return res.status(400).json({ message: "Book is not available" });
    }

    // Check if the student already borrowed this book
    const alreadyBorrowed = student.currentlyBorrowedBooks.find(b => b.book.toString() === bookId);
    if (alreadyBorrowed) {
      return res.status(400).json({ message: "Student already borrowed this book" });
    }

    // Max borrow limit check
    if (student.currentlyBorrowedBooks.length >= 5) {
      return res.status(400).json({ message: "Student cannot borrow more than 5 books" });
    }

    const borrowedAt = new Date();
    const dueDate = new Date();
    dueDate.setDate(borrowedAt.getDate() + 14); // 14-day borrow period

    // Add to student's currently borrowed
    student.currentlyBorrowedBooks.push({ book: book._id, borrowedAt, dueDate });

    // Update book quantity
    book.quantity -= 1;
    book.availability = book.quantity > 0 ? 'available' : 'outOfStock';

    // Update history on book
    book.usersHistory.push({ user: student._id, borrowedAt });

    student.pendingBorrowRequests = student.pendingBorrowRequests.filter(
      req => req.book.toString() !== bookId
    );

    await student.save();
    await book.save();

    res.status(200).json({ message: "Borrow request approved successfully" });

  } catch (error) {
    console.error("Error in approving borrow request:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// ===============================
// STUDENT: Request to Return Book
// ===============================
export const requestReturn = async (req, res) => {
  try {
    const { bookId } = req.body;
    const student = await User.findById(req.user._id);

    const isBorrowed = student.currentlyBorrowedBooks.find(b => b.book.toString() === bookId);
    const alreadyRequested = student.pendingReturnRequests.find(r => r.book.toString() === bookId);

    if (!isBorrowed) {
      return res.status(400).json({ message: "This book is not currently borrowed." });
    }

    if (alreadyRequested) {
      return res.status(400).json({ message: "Already requested to return this book." });
    }

    student.pendingReturnRequests.push({ book: bookId });
    await student.save();

    res.status(200).json({ message: "Return request submitted." });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// ===============================
// LIBRARIAN: Get Return Requests
// ===============================
export const getReturnRequestsForLibrarian = async (req, res) => {
  try {
    const librarian = await User.findById(req.user._id);

    if (librarian.role !== 'librarian') {
      return res.status(403).json({ message: "Access denied" });
    }

    const users = await User.find({
      'pendingReturnRequests.book': { $exists: true }
    }).populate('pendingReturnRequests.book');

    const relevantReturns = users.flatMap(user =>
      user.pendingReturnRequests
        .filter(req => req.book && req.book.library.toString() === librarian.assignedLibrary.toString())
        .map(req => ({
          studentId: user._id,
          studentName: user.name,
          bookTitle: req.book.title,
          bookId: req.book._id,
          requestedAt: req.requestedAt
        }))
    );

    res.status(200).json(relevantReturns);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};


// ==================================
// LIBRARIAN: Approve Return Request
// ==================================
export const approveReturnRequest = async (req, res) => {
  try {
    const { studentId, bookId } = req.body;

    const librarian = await User.findById(req.user._id);
    if (librarian.role !== 'librarian') {
      return res.status(403).json({ message: "Only librarians can approve return requests." });
    }

    const student = await User.findById(studentId);
    const book = await Book.findById(bookId);

    if (!student || !book) {
      return res.status(404).json({ message: "Student or Book not found" });
    }

    // Ensure librarian is approving return for their own library
    if (!librarian.assignedLibrary.equals(book.library)) {
      return res.status(403).json({ message: "You can only approve returns for your assigned library." });
    }

    const borrowedBookIndex = student.currentlyBorrowedBooks.findIndex(b => b.book.toString() === bookId);
    if (borrowedBookIndex === -1) {
      return res.status(400).json({ message: "This book is not currently borrowed by the student." });
    }

    const borrowedData = student.currentlyBorrowedBooks[borrowedBookIndex];
    const returnedAt = new Date();
    const dueDate = new Date(borrowedData.dueDate);
    const overdueDays = Math.ceil((returnedAt - dueDate) / (1000 * 60 * 60 * 24));
    const fine = overdueDays > 0 ? overdueDays * 10 : 0;

    // Remove from currently borrowed
    student.currentlyBorrowedBooks.splice(borrowedBookIndex, 1);

    // Add to previously borrowed
    student.previouslyBorrowedBooks.unshift({
      book: book._id,
      borrowedAt: borrowedData.borrowedAt,
      returnedAt,
      finePaid: fine
    });

    // Keep only last 5 previous books
    if (student.previouslyBorrowedBooks.length > 5) {
      student.previouslyBorrowedBooks.pop();
    }

    // Update book quantity
    book.quantity += 1;
    book.availability = 'available';

    // Update book history (set returnedAt)
    const historyEntry = book.usersHistory.find(entry =>
      entry.user.toString() === studentId && !entry.returnedAt
    );
    if (historyEntry) {
      historyEntry.returnedAt = returnedAt;
    }

    // Update library fine stats
    const library = await Library.findById(book.library);
    if (fine > 0) {
      library.totalFineCollected += fine;
      await library.save();
    }
    
    student.pendingReturnRequests = student.pendingReturnRequests.filter(
      req => req.book.toString() !== bookId
    );

    await student.save();
    await book.save();

    res.status(200).json({
      message: "Book returned successfully",
      finePaid: fine > 0 ? `₹${fine}` : "No fine"
    });

  } catch (error) {
    console.error("Error in approving return request:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const denyBorrowRequest = async (req, res) => {
  const { studentId, bookId, message } = req.body;
  const librarian = req.user;

  const student = await User.findById(studentId);
  const book = await Book.findById(bookId);

  if (!student || !book) return res.status(404).json({ error: 'Student or Book not found' });

  if (book.library.toString() !== librarian.assignedLibrary.toString())
    return res.status(403).json({ error: 'Not authorized to manage this book' });

  const request = student.pendingBorrowRequests.find(
    r => r.book.toString() === bookId && r.status === 'pending'
  );

  if (!request) return res.status(404).json({ error: 'No pending borrow request found' });

  request.status = 'denied';
  request.message = message || 'Request denied by librarian';

  await student.save();
  res.json({ message: 'Borrow request denied' });
};

export const getMyRequests = async (req, res) => {
  const user = await User.findById(req.user._id)
    .populate('pendingBorrowRequests.book', 'title author')
    .populate('pendingBorrowRequests.library', 'name');

  if (!user){
    res.status(404).json({ error: 'User not found' });
    return
  }
   
  

  const requests = user.pendingBorrowRequests.map(req => ({
    bookTitle: req.book?.title || 'Unknown',
    author: req.book?.author || 'Unknown',
    // libraryName: req.library?.name || 'Unknown Library',
    status: req.status,
    requestedAt: req.requestedAt,
    message: req.message || '',
  }));

  res.json({ requests });
};

export const getMyBooks = async (req, res) => {
  const user = await User.findById(req.user._id)
    .populate('currentlyBorrowedBooks.book', 'title author category')
    .populate('previouslyBorrowedBooks.book', 'title author category');
  
  if (!user){
    res.status(404).json({ error: 'User not found' });
    return
  }
     

  const currentBooks = user.currentlyBorrowedBooks.map(entry => ({
    bookId: entry.book._id,
    title: entry.book.title,
    author: entry.book.author,
    category: entry.book.category,
    borrowedAt: entry.borrowedAt,
    dueDate: entry.dueDate
  }));

  const previousBooks = user.previouslyBorrowedBooks.map(entry => ({
    bookId: entry.book._id,
    title: entry.book.title,
    author: entry.book.author,
    category: entry.book.category,
    borrowedAt: entry.borrowedAt,
    returnedAt: entry.returnedAt,
    finePaid: entry.finePaid
  }));

  res.json({
    currentlyBorrowing: currentBooks,
    previouslyBorrowed: previousBooks
  });
};