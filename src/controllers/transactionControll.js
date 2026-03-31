import { query, getConnection } from '../db/pool.js';

// Get all transactions
export const getAllTransactions = async (req, res) => {
  try {
    console.log('📊 Fetching all transactions...');
    
    const transactions = await query(`
      SELECT 
        t.id_transaction,
        t.id_user,
        u.username,
        u.role,
        t.total_amount,
        t.payment_method,
        t.status,
        DATE_FORMAT(t.created_at, '%Y-%m-%d %H:%i:%s') as created_at
      FROM transactions t
      LEFT JOIN users u ON t.id_user = u.id_user
      ORDER BY t.created_at DESC
    `);
    
    console.log(`✅ Found ${transactions.length} transactions`);
    
    res.json({
      success: true,
      message: 'Transactions retrieved successfully',
      data: transactions
    });
    
  } catch (error) {
    console.error('❌ Get transactions error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get transaction by ID with product details
export const getTransactionById = async (req, res) => {
  try {
    const { id } = req.params;
    console.log(`📊 Fetching transaction ID: ${id}`);
    
    // Get transaction header
    const transactions = await query(`
      SELECT 
        t.id_transaction,
        t.id_user,
        u.username,
        u.role,
        t.total_amount,
        t.payment_method,
        t.status,
        DATE_FORMAT(t.created_at, '%Y-%m-%d %H:%i:%s') as created_at
      FROM transactions t
      LEFT JOIN users u ON t.id_user = u.id_user
      WHERE t.id_transaction = ?
    `, [id]);
    
    if (transactions.length === 0) {
      console.log(`❌ Transaction ID ${id} not found`);
      return res.status(404).json({
        success: false,
        message: 'Transaction not found'
      });
    }
    
    // Get transaction details WITH PRODUCT NAMES
    const transactionDetails = await query(`
      SELECT 
        td.id_transaction_detail,
        td.id_product,
        p.name_product,  -- ✅ NAMA PRODUCT DISINI
        p.price as original_price,
        td.quantity,
        td.price_per_unit,
        td.subtotal
      FROM transaction_details td
      LEFT JOIN products p ON td.id_product = p.id_product  -- ✅ JOIN DENGAN PRODUCTS
      WHERE td.id_transaction = ?
      ORDER BY td.id_transaction_detail
    `, [id]);
    
    console.log(`✅ Found ${transactionDetails.length} items in transaction ${id}`);
    
    const transaction = {
      ...transactions[0],
      items: transactionDetails  // ✅ INCLUDE ITEMS WITH PRODUCT NAMES
    };
    
    res.json({
      success: true,
      message: 'Transaction retrieved successfully',
      data: transaction
    });
    
  } catch (error) {
    console.error('❌ Get transaction error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Create new transaction WITH PRODUCT NAMES IN RESPONSE
export const createTransaction = async (req, res) => {
  const connection = await getConnection();
  console.log('🛒 Starting new transaction creation...');
  
  try {
    await connection.beginTransaction();
    
    const { total_amount, payment_method, items } = req.body;
    
    console.log('📦 Transaction data:', {
      total_amount,
      payment_method,
      items_count: items?.length || 0
    });
    
    // Validation
    if (!total_amount || !payment_method || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Total amount, payment method and items are required'
      });
    }
    
    // Validate each item
    const itemDetails = [];
    let calculatedTotal = 0;
    
    for (const item of items) {
      if (!item.id_product || !item.quantity || item.quantity <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Each item must have valid product ID and quantity > 0'
        });
      }
      
      // Check product availability with promise
      const products = await new Promise((resolve, reject) => {
        connection.query(
          'SELECT id_product, name_product, price, stock FROM products WHERE id_product = ?',
          [item.id_product],
          (error, results) => {
            if (error) reject(error);
            else resolve(results);
          }
        );
      });
      
      if (products.length === 0) {
        return res.status(400).json({
          success: false,
          message: `Product with ID ${item.id_product} not found`
        });
      }
      
      const product = products[0];
      console.log(`📋 Product ${product.name_product}: stock=${product.stock}, requested=${item.quantity}`);
      
      if (product.stock < item.quantity) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for "${product.name_product}". Available: ${product.stock}, Requested: ${item.quantity}`
        });
      }
      
      const subtotal = product.price * item.quantity;
      calculatedTotal += subtotal;
      
      itemDetails.push({
        id_product: item.id_product,
        name_product: product.name_product,  // ✅ SIMPAN NAMA PRODUCT
        quantity: item.quantity,
        price: product.price,
        subtotal: subtotal
      });
    }
    
    // Validate total amount (allow 1% difference for rounding)
    const difference = Math.abs(calculatedTotal - total_amount);
    const allowedDifference = calculatedTotal * 0.01; // 1% tolerance
    
    if (difference > allowedDifference && difference > 1000) {
      console.warn(`⚠️ Total amount mismatch: sent ${total_amount}, calculated ${calculatedTotal}`);
    }
    
    // Create transaction header
    const transactionResult = await new Promise((resolve, reject) => {
      connection.query(
        'INSERT INTO transactions (id_user, total_amount, payment_method, status) VALUES (?, ?, ?, ?)',
        [req.user.id, total_amount, payment_method, 'completed'],
        (error, results) => {
          if (error) reject(error);
          else resolve(results);
        }
      );
    });
    
    const transactionId = transactionResult.insertId;
    console.log(`✅ Transaction header created with ID: ${transactionId}`);
    
    // Create transaction details and update product stock
    for (const item of itemDetails) {
      console.log(`📝 Processing item: ${item.name_product} x${item.quantity}`);
      
      // Insert transaction detail
      await new Promise((resolve, reject) => {
        connection.query(
          'INSERT INTO transaction_details (id_transaction, id_product, quantity, price_per_unit, subtotal) VALUES (?, ?, ?, ?, ?)',
          [transactionId, item.id_product, item.quantity, item.price, item.subtotal],
          (error, results) => {
            if (error) reject(error);
            else resolve(results);
          }
        );
      });
      
      // Update product stock
      await new Promise((resolve, reject) => {
        connection.query(
          'UPDATE products SET stock = stock - ? WHERE id_product = ?',
          [item.quantity, item.id_product],
          (error, results) => {
            if (error) reject(error);
            else resolve(results);
          }
        );
      });
      
      console.log(`✅ Item processed, new stock updated for product ${item.id_product}`);
    }
    
    // Get complete transaction data WITH PRODUCT NAMES
    const transactions = await new Promise((resolve, reject) => {
      connection.query(`
        SELECT 
          t.id_transaction,
          t.id_user,
          u.username,
          u.role,
          t.total_amount,
          t.payment_method,
          t.status,
          DATE_FORMAT(t.created_at, '%Y-%m-%d %H:%i:%s') as created_at
        FROM transactions t
        LEFT JOIN users u ON t.id_user = u.id_user
        WHERE t.id_transaction = ?
      `, [transactionId], (error, results) => {
        if (error) reject(error);
        else resolve(results);
      });
    });
    
    // Get transaction details WITH PRODUCT NAMES for response
    const transactionDetails = await new Promise((resolve, reject) => {
      connection.query(`
        SELECT 
          td.id_transaction_detail,
          td.id_product,
          p.name_product,  -- ✅ NAMA PRODUCT DI RESPONSE
          td.quantity,
          td.price_per_unit,
          td.subtotal
        FROM transaction_details td
        LEFT JOIN products p ON td.id_product = p.id_product  -- ✅ JOIN DENGAN PRODUCTS
        WHERE td.id_transaction = ?
        ORDER BY td.id_transaction_detail
      `, [transactionId], (error, results) => {
        if (error) reject(error);
        else resolve(results);
      });
    });
    
    const newTransaction = {
      ...transactions[0],
      items: transactionDetails  // ✅ RESPONSE INCLUDE ITEMS WITH PRODUCT NAMES
    };
    
    await connection.commit();
    console.log(`🎉 Transaction ${transactionId} completed successfully!`);
    
    res.status(201).json({
      success: true,
      message: 'Transaction created successfully',
      data: newTransaction
    });
    
  } catch (error) {
    await connection.rollback();
    console.error('❌ Create transaction error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  } finally {
    connection.release();
    console.log('🔗 Database connection released');
  }
};

// Update transaction
export const updateTransaction = async (req, res) => {
  try {
    const { id } = req.params;
    const { payment_method, status } = req.body;
    
    console.log(`✏️ Updating transaction ID: ${id}`, { payment_method, status });
    
    // Check if transaction exists
    const existingTransactions = await query(
      'SELECT id_transaction, status FROM transactions WHERE id_transaction = ?',
      [id]
    );
    
    if (existingTransactions.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found'
      });
    }
    
    // Validate status
    const allowedStatuses = ['pending', 'completed', 'cancelled'];
    if (status && !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Allowed: pending, completed, cancelled'
      });
    }
    
    // Update transaction
    await query(
      'UPDATE transactions SET payment_method = COALESCE(?, payment_method), status = COALESCE(?, status) WHERE id_transaction = ?',
      [payment_method, status, id]
    );
    
    // Get updated transaction
    const updatedTransactions = await query(`
      SELECT 
        t.id_transaction,
        t.id_user,
        u.username,
        u.role,
        t.total_amount,
        t.payment_method,
        t.status,
        DATE_FORMAT(t.created_at, '%Y-%m-%d %H:%i:%s') as created_at
      FROM transactions t
      LEFT JOIN users u ON t.id_user = u.id_user
      WHERE t.id_transaction = ?
    `, [id]);
    
    console.log(`✅ Transaction ${id} updated successfully`);
    
    res.json({
      success: true,
      message: 'Transaction updated successfully',
      data: updatedTransactions[0]
    });
    
  } catch (error) {
    console.error('❌ Update transaction error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get transactions by date range
export const getTransactionsByDate = async (req, res) => {
  try {
    const { start_date, end_date } = req.query;
    
    console.log(`📅 Fetching transactions from ${start_date} to ${end_date}`);
    
    if (!start_date || !end_date) {
      return res.status(400).json({
        success: false,
        message: 'Start date and end date are required'
      });
    }
    
    const transactions = await query(`
      SELECT 
        t.id_transaction,
        t.id_user,
        u.username,
        u.role,
        t.total_amount,
        t.payment_method,
        t.status,
        DATE_FORMAT(t.created_at, '%Y-%m-%d %H:%i:%s') as created_at,
        (SELECT COUNT(*) FROM transaction_details td WHERE td.id_transaction = t.id_transaction) as item_count
      FROM transactions t
      LEFT JOIN users u ON t.id_user = u.id_user
      WHERE DATE(t.created_at) BETWEEN ? AND ?
      ORDER BY t.created_at DESC
    `, [start_date, end_date]);
    
    console.log(`✅ Found ${transactions.length} transactions in date range`);
    
    res.json({
      success: true,
      message: 'Transactions by date retrieved successfully',
      data: transactions
    });
    
  } catch (error) {
    console.error('❌ Get transactions by date error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get daily sales report
export const getDailySalesReport = async (req, res) => {
  try {
    const { date } = req.query;
    const targetDate = date || new Date().toISOString().split('T')[0];
    
    console.log(`📊 Generating daily sales report for: ${targetDate}`);
    
    const report = await query(`
      SELECT 
        DATE(t.created_at) as sale_date,
        COUNT(DISTINCT t.id_transaction) as transaction_count,
        SUM(t.total_amount) as total_sales,
        AVG(t.total_amount) as average_transaction,
        MIN(t.total_amount) as min_transaction,
        MAX(t.total_amount) as max_transaction,
        t.payment_method,
        COUNT(*) as payment_count
      FROM transactions t
      WHERE DATE(t.created_at) = ? AND t.status = 'completed'
      GROUP BY t.payment_method
      ORDER BY total_sales DESC
    `, [targetDate]);
    
    // Get top selling products for the day
    const topProducts = await query(`
      SELECT 
        p.name_product,
        SUM(td.quantity) as total_quantity,
        SUM(td.subtotal) as total_revenue,
        COUNT(DISTINCT t.id_transaction) as transaction_count
      FROM transaction_details td
      JOIN products p ON td.id_product = p.id_product
      JOIN transactions t ON td.id_transaction = t.id_transaction
      WHERE DATE(t.created_at) = ? AND t.status = 'completed'
      GROUP BY td.id_product, p.name_product
      ORDER BY total_quantity DESC
      LIMIT 10
    `, [targetDate]);
    
    console.log(`✅ Daily report generated for ${targetDate}`);
    
    res.json({
      success: true,
      message: 'Daily sales report retrieved successfully',
      data: {
        date: targetDate,
        summary: report,
        top_products: topProducts
      }
    });
    
  } catch (error) {
    console.error('❌ Get daily sales report error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Calculate transaction statistics
export const getTransactionStatistics = async (req, res) => {
  try {
    console.log('📈 Calculating transaction statistics...');
    
    const today = new Date().toISOString().split('T')[0];
    
    const statistics = await query(`
      SELECT 
        -- Today's statistics
        (SELECT COUNT(*) FROM transactions WHERE DATE(created_at) = ?) as today_count,
        (SELECT COALESCE(SUM(total_amount), 0) FROM transactions WHERE DATE(created_at) = ? AND status = 'completed') as today_sales,
        
        -- This month statistics
        (SELECT COUNT(*) FROM transactions WHERE MONTH(created_at) = MONTH(CURDATE()) AND YEAR(created_at) = YEAR(CURDATE())) as month_count,
        (SELECT COALESCE(SUM(total_amount), 0) FROM transactions WHERE MONTH(created_at) = MONTH(CURDATE()) AND YEAR(created_at) = YEAR(CURDATE()) AND status = 'completed') as month_sales,
        
        -- All time statistics
        (SELECT COUNT(*) FROM transactions) as total_count,
        (SELECT COALESCE(SUM(total_amount), 0) FROM transactions WHERE status = 'completed') as total_sales,
        
        -- Status distribution
        (SELECT COUNT(*) FROM transactions WHERE status = 'completed') as completed_count,
        (SELECT COUNT(*) FROM transactions WHERE status = 'pending') as pending_count,
        (SELECT COUNT(*) FROM transactions WHERE status = 'cancelled') as cancelled_count,
        
        -- Payment method distribution
        (SELECT COUNT(*) FROM transactions WHERE payment_method = 'cash') as cash_count,
        (SELECT COUNT(*) FROM transactions WHERE payment_method = 'credit_card') as credit_card_count,
        (SELECT COUNT(*) FROM transactions WHERE payment_method = 'debit_card') as debit_card_count,
        (SELECT COUNT(*) FROM transactions WHERE payment_method = 'e-wallet') as ewallet_count
    `, [today, today]);
    
    console.log('✅ Transaction statistics calculated');
    
    res.json({
      success: true,
      message: 'Transaction statistics retrieved successfully',
      data: statistics[0]
    });
    
  } catch (error) {
    console.error('❌ Get transaction statistics error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};