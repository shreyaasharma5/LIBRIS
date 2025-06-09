import express from 'express';
import { getBooksByLibrary, addBook,getBookById, localSearch, globalSearch, updateBook, deleteBook } from '../controllers/bookController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/add-book/:libraryId', protect, authorize(['librarian']), addBook);
router.get('/library/:libraryId/books', protect, authorize(['student','librarian']), getBooksByLibrary);
router.get('/:bookId', protect, authorize(['student', 'librarian', 'admin']), getBookById);
router.get("/search/local",  localSearch);
router.put("/update/:bookId", protect, authorize(['librarian']), updateBook);
router.delete("/delete/:bookId", protect, authorize(['librarian']), deleteBook);

router.get("/search/global",  globalSearch);
export default router;
