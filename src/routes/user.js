import express from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { adminOnly } from '../middleware/role.js';
import { 
  getProfile, 
  registerUser, 
  deactivateUser,
  getAllUsers,
  toggleUserStatus // Import fungsi baru
} from '../controllers/userController.js';

const router = express.Router();

// ==================== ROUTES LAMA ====================
router.get('/profile', authMiddleware, getProfile);
router.get('/', authMiddleware, adminOnly, getAllUsers);
router.post('/register', authMiddleware, adminOnly, registerUser);
router.put('/deactivate', authMiddleware, adminOnly, deactivateUser);

// ==================== FIX 404 TOMBOL AKSI ====================
// Route untuk menangani pemanggilan toggle status dari Frontend
router.put('/toggle/:id', authMiddleware, adminOnly, toggleUserStatus);

export default router;