import express from 'express';
import { 
  getAllCategories, 
  createCategory, 
  updateCategory, 
  deleteCategory 
} from '../controllers/categoryController.js';
import { authMiddleware, adminOnly } from '../middleware/auth.js';

const router = express.Router();

// Semua user yang login bisa melihat kategori (untuk dropdown di Dashboard)
router.get('/', authMiddleware, getAllCategories);

// Hanya Admin yang bisa menambah, mengedit, dan menghapus kategori
router.post('/', authMiddleware, adminOnly, createCategory);
router.put('/:id', authMiddleware, adminOnly, updateCategory);
router.delete('/:id', authMiddleware, adminOnly, deleteCategory);

export default router;