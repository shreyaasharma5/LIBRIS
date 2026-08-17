import express from 'express';
import { getAllLibraries, addLibrary } from '../controllers/libraryController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', getAllLibraries);


export default router;
