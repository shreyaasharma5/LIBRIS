import asyncHandler from 'express-async-handler';
import Library from '../models/Library.js';
import Book from '../models/Book.js';
import mongoose from 'mongoose';

export const getBooksByLibrary = asyncHandler(async (req, res) => {
    const { libraryId } = req.params;
  
   
    const library = await Library.findById(libraryId);
    if (!library) {
      res.status(404);
      throw new Error('Library not found');
    }
  
    
    const books = await Book.find({ library: libraryId });
  
    res.status(200).json({
      success: true,
      totalBooks: books.length,
      books,
    });
  });
  
  export const addBook = asyncHandler(async (req, res) => {
    const { libraryId } = req.params;
    const {
      title,
      author,
      isbn,
      category,
      description,
      summary,
      yearOfPublication,
      coverImageUrl,
      quantity,
    } = req.body;
  
    // Check if the library exists
    const library = await Library.findById(libraryId);
    if (!library) {
      res.status(404);
      throw new Error("Library not found");
    }
  
    // Check if the book with the same ISBN already exists in the library
    const existingBook = await Book.findOne({ isbn, library: libraryId });
    if (existingBook) {
      res.status(400);
      throw new Error("Book with this ISBN already exists in this library");
    }
  
    // Set availability based on quantity
    const availability = quantity > 0 ? "available" : "outOfStock";
  
    // Create the new book
    const book = await Book.create({
      title,
      author,
      isbn,
      category,
      description,
      summary,
      yearOfPublication,
      coverImageUrl,
      quantity,
      availability,
      addedBy: req.user._id, // The librarian adding the book
      library: libraryId,
    });
  
    if (!book) {
      res.status(400);
      throw new Error("Failed to add the book");
    }
  
    // Populate the library name before sending the response
    const populatedBook = await book.populate("library", "name");
  
    res.status(201).json({
      success: true,
      message: `Book "${populatedBook.title}" added successfully to ${library.name}`,
      book: populatedBook,
    });
  });
  

  export const getBookById = asyncHandler(async (req, res) => {
    const bookId = req.params.bookId; // Corrected to bookId
  
    // Validate the ObjectId format
    if (!mongoose.Types.ObjectId.isValid(bookId)) {
      res.status(400).json({
        success: false,
        message: "Invalid book ID format",
      });
      return;
    }
  
    // Find the book by ID
    const book = await Book.findById(bookId);
  
    if (!book) {
      res.status(404);
      throw new Error("Book not found");
    }
  
    // Find similar books by category and exclude the current book
    const similarBooks = await Book.find({
      category: book.category,
      _id: { $ne: book._id },
    })
      .limit(5) // Limit to 5 similar books
      .select("title author category coverImageUrl"); // Select only necessary fields
  
    res.status(200).json({
      success: true,
      book,
      similarBooks,
    });
  });

  export const localSearch = async (req, res) => {
    try {
      const { query, libraryId } = req.query;
  
      if (!query || !libraryId) {
        return res.status(400).json({ success: false, message: "Missing query or library ID" });
      }
  
      const books = await Book.find({
        library: libraryId, // Filter by library
        $or: [
          { title: { $regex: query, $options: "i" } },
          { author: { $regex: query, $options: "i" } },
          { category: { $regex: query, $options: "i" } },
        ],
      }).select("title author category coverImageUrl");
  
      res.json({ success: true, books });
    } catch (error) {
      console.error("Error in local search:", error);
      res.status(500).json({ success: false, message: "Error searching books" });
    }
  };
  export const globalSearch = async (req, res) => {
    try {
      const { query } = req.query;
  
      if (!query) {
        return res.status(400).json({ success: false, message: "Missing search query" });
      }
  
      const books = await Book.find({
        $or: [
          { title: { $regex: query, $options: "i" } },
          { author: { $regex: query, $options: "i" } },
          { category: { $regex: query, $options: "i" } },
        ],
      })
        .populate("library", "name location")
        .select("title author category coverImageUrl library");
  
      res.json({ success: true, books });
    } catch (error) {
      console.error("Error in global search:", error);
      res.status(500).json({ success: false, message: "Error searching books" });
    }
  };  
  
  export const updateBook = async (req, res) => {
    try {
      const { bookId } = req.params;
      const updatedData = req.body;
  
      const updatedBook = await Book.findByIdAndUpdate(bookId, updatedData, {
        new: true,
        runValidators: true,
      });
  
      if (!updatedBook) {
        return res.status(404).json({ success: false, message: 'Book not found' });
      }
  
      res.status(200).json({
        success: true,
        message: 'Book updated successfully',
        book: updatedBook,
      });
    } catch (error) {
      console.error('Update Error:', error);
      res.status(500).json({ success: false, message: 'Failed to update book', error: error.message });
    }
  };

  export const deleteBook = async (req, res) => {
    try {
      const { bookId } = req.params;
  
      const deletedBook = await Book.findByIdAndDelete(bookId);
  
      if (!deletedBook) {
        return res.status(404).json({ success: false, message: 'Book not found' });
      }
  
      res.status(200).json({
        success: true,
        message: 'Book deleted successfully',
      });
    } catch (error) {
      console.error('Delete Error:', error);
      res.status(500).json({ success: false, message: 'Failed to delete book', error: error.message });
    }
  };