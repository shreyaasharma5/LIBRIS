import express from 'express';
import {
  registerUser,
  loginUser,
  googleLogin,
  getProfile,
  updateProfile,
  updatePersonalization,
  getPersonalization,
} from '../controllers/authController.js';

import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/google', googleLogin);

router.get('/profile', protect, authorize(['student']), getProfile);
router.put('/profile', protect, authorize(['student']), updateProfile);

router.get(
  '/personalization',
  protect,
  authorize(['student']),
  getPersonalization
);

router.put(
  '/personalization',
  protect,
  authorize(['student']),
  updatePersonalization
);

export default router;