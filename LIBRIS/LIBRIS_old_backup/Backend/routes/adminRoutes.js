import express from 'express';
import { getUsers, assignLibrarian ,addLibrary,getAllLibraries, updateUserRole, deleteUser} from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/users', protect, authorize(['admin']), getUsers);
router.post('/add-library', protect, authorize(['admin']), addLibrary);
router.get('/libraries', protect, authorize(['admin']), getAllLibraries);
router.put('/assign-librarian/:libraryId', protect, authorize(['admin']), assignLibrarian);
router.put('/update-role/:userId', protect, authorize(['admin']), updateUserRole);
router.delete('/delete-user/:userId', protect, authorize(['admin']), deleteUser);

export default router;
