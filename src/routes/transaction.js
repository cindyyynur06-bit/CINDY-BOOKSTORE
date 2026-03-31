import express from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { cashierOnly, adminOnly } from '../middleware/role.js';
import {
  getAllTransactions,
  getTransactionById,
  createTransaction,
  updateTransaction,
  getTransactionsByDate,
  getDailySalesReport,
  getTransactionStatistics
} from '../controllers/transactionController.js';

const router = express.Router();

// GET /transactions (Cashier only) - Get all transactions
router.get('/', authMiddleware, cashierOnly, getAllTransactions);

// GET /transactions/by-date (Cashier only) - Get transactions by date range
router.get('/by-date', authMiddleware, cashierOnly, getTransactionsByDate);

// GET /transactions/daily-report (Admin only) - Get daily sales report
router.get('/daily-report', authMiddleware, adminOnly, getDailySalesReport);

// GET /transactions/statistics (Admin only) - Get transaction statistics
router.get('/statistics', authMiddleware, adminOnly, getTransactionStatistics);

// GET /transactions/:id (Cashier only) - Get transaction by ID WITH PRODUCT NAMES
router.get('/:id', authMiddleware, cashierOnly, getTransactionById);

// POST /transactions (Cashier only) - Create new transaction WITH PRODUCT NAMES
router.post('/', authMiddleware, cashierOnly, createTransaction);

// PUT /transactions/:id (Cashier only) - Update transaction
router.put('/:id', authMiddleware, cashierOnly, updateTransaction);

export default router;