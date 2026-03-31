const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');

const app = express();

// Database configuration
const pool = new Pool({
  user: 'postgres', 
  host: 'localhost',
  database: 'db_tokoo_bukuu', 
  password: 'postgres', 
  port: 5432,
});

// Test database connection
pool.connect((err, client, release) => {
  if (err) {
    console.error('Error connecting to database:', err.stack);
  } else {
    console.log('Database connected successfully!');
    release();
  }
});

// Middleware
app.use(cors());
app.use(express.json());

// ==================== MIDDLEWARE ====================

// ✅ AUTH MIDDLEWARE
const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ 
      success: false,
      message: 'Token required' 
    });
  }
  
  try {
    const user = jwt.verify(token, 'secret123');
    req.user = user;
    next();
  } catch (error) {
    return res.status(403).json({ 
      success: false,
      message: 'Invalid token' 
    });
  }
};

// ✅ ROLE MIDDLEWARE
const adminOnly = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ 
      success: false,
      message: 'Access denied. Admin only.' 
    });
  }
  next();
};

const cashierOnly = (req, res, next) => {
  if (req.user.role !== 'cashier') {
    return res.status(403).json({ 
      success: false,
      message: 'Access denied. Cashier only.' 
    });
  }
  next();
};

const adminOrCashier = (req, res, next) => {
  if (req.user.role !== 'admin' && req.user.role !== 'cashier') {
    return res.status(403).json({ 
      success: false,
      message: 'Access denied. Admin or Cashier only.' 
    });
  }
  next();
};

// ✅ PASSWORD COMPARISON FUNCTION
const comparePassword = async (inputPassword, storedPassword) => {
  // Jika password disimpan dalam plain text
  if (!storedPassword.startsWith('$2a$')) {
    return inputPassword === storedPassword;
  }
  
  // Jika password di-hash (bcrypt)
  try {
    return await bcrypt.compare(inputPassword, storedPassword);
  } catch (error) {
    return false;
  }
};

// ==================== AUTH ROUTES ====================

// ✅ LOGIN
app.post('/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    console.log('Login attempt:', username);
    
    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username and password required'
      });
    }
    
    // Find user from database
    const query = 'SELECT * FROM users WHERE username = $1';
    const result = await pool.query(query, [username]);
    
    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'User not found'
      });
    }
    
    const user = result.rows[0];
    
    // Check password
    const isValidPassword = await comparePassword(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: 'Invalid password'
      });
    }
    
    const token = jwt.sign(
      { 
        id: user.id_user,
        username: user.username, 
        role: user.role,
        email: user.email
      },
      'secret123',
      { expiresIn: '3d' }
    );
    
    res.json({
      success: true,
      message: 'Login berhasil',
      data: {
        user: { 
          id: user.id_user,
          username: user.username, 
          role: user.role,
          email: user.email
        },
        access_token: token
      }
    });
    
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error: ' + error.message 
    });
  }
});

// ✅ REFRESH TOKEN
app.post('/auth/refresh-token', authMiddleware, (req, res) => {
  try {
    const newToken = jwt.sign(
      { 
        id: req.user.id,
        username: req.user.username, 
        role: req.user.role,
        email: req.user.email
      },
      'secret123',
      { expiresIn: '3d' }
    );
    
    res.json({
      success: true,
      message: 'Token refreshed successfully',
      data: { access_token: newToken }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error: ' + error.message 
    });
  }
});

// ✅ LOGOUT
app.post('/auth/logout', authMiddleware, (req, res) => {
  try {
    res.json({
      success: true,
      message: 'Logout berhasil'
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error: ' + error.message 
    });
  }
});

// ==================== CATEGORIES ROUTES (ADMIN ONLY) ====================

// ✅ GET ALL CATEGORIES - Admin only
app.get('/categories', authMiddleware, adminOnly, async (req, res) => {
  try {
    const query = 'SELECT * FROM categories ORDER BY id_category';
    const result = await pool.query(query);
    
    res.json({
      success: true,
      message: 'Categories retrieved successfully',
      data: result.rows
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error: ' + error.message 
    });
  }
});

// ✅ GET CATEGORY BY ID - Admin only
app.get('/categories/:id', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { id } = req.params;
    const query = 'SELECT * FROM categories WHERE id_category = $1';
    const result = await pool.query(query, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Category retrieved successfully',
      data: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error: ' + error.message 
    });
  }
});

// ✅ STORE NEW CATEGORY - Admin only
app.post('/categories', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { name_category, description } = req.body;
    
    if (!name_category) {
      return res.status(400).json({
        success: false,
        message: 'Category name is required'
      });
    }
    
    const query = `
      INSERT INTO categories (name_category, description) 
      VALUES ($1, $2) 
      RETURNING *
    `;
    const result = await pool.query(query, [name_category, description || null]);
    
    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error: ' + error.message 
    });
  }
});

// ✅ MODIFY EXISTING CATEGORY - Admin only
app.put('/categories/:id', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { id } = req.params;
    const { name_category, description } = req.body;
    
    const checkQuery = 'SELECT * FROM categories WHERE id_category = $1';
    const checkResult = await pool.query(checkQuery, [id]);
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }
    
    const query = `
      UPDATE categories 
      SET name_category = $1, description = $2 
      WHERE id_category = $3 
      RETURNING *
    `;
    const result = await pool.query(query, [
      name_category || checkResult.rows[0].name_category,
      description !== undefined ? description : checkResult.rows[0].description,
      id
    ]);
    
    res.json({
      success: true,
      message: 'Category updated successfully',
      data: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error: ' + error.message 
    });
  }
});

// ✅ DELETE EXISTING CATEGORY - Admin only
app.delete('/categories/:id', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { id } = req.params;
    
    const checkQuery = 'SELECT * FROM categories WHERE id_category = $1';
    const checkResult = await pool.query(checkQuery, [id]);
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }
    
    const deleteQuery = 'DELETE FROM categories WHERE id_category = $1 RETURNING *';
    const result = await pool.query(deleteQuery, [id]);
    
    res.json({
      success: true,
      message: 'Category deleted successfully',
      data: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error: ' + error.message 
    });
  }
});

// ==================== USER MANAGEMENT ROUTES ====================

// ✅ GET ALL USERS (Admin only)
app.get('/users', authMiddleware, adminOnly, async (req, res) => {
  try {
    const query = 'SELECT id_user, username, email, role, created_at FROM users ORDER BY id_user';
    const result = await pool.query(query);
    
    res.json({
      success: true,
      message: 'Users retrieved successfully',
      data: result.rows
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error: ' + error.message 
    });
  }
});

// ✅ GET USER BY ID (Admin only)
app.get('/users/:id', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { id } = req.params;
    const query = 'SELECT id_user, username, email, role, created_at FROM users WHERE id_user = $1';
    const result = await pool.query(query, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    res.json({
      success: true,
      message: 'User retrieved successfully',
      data: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error: ' + error.message 
    });
  }
});

// ✅ PROFILE
app.get('/profile', authMiddleware, async (req, res) => {
  try {
    const query = 'SELECT id_user, username, email, role FROM users WHERE id_user = $1';
    const result = await pool.query(query, [req.user.id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Profile retrieved successfully',
      data: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error: ' + error.message 
    });
  }
});

// ✅ UPDATE PROFILE
app.put('/profile', authMiddleware, async (req, res) => {
  try {
    const { username, email } = req.body;
    const userId = req.user.id;
    
    if (!username && !email) {
      return res.status(400).json({
        success: false,
        message: 'No data to update'
      });
    }
    
    // Check if username or email already exists (excluding current user)
    if (username || email) {
      const checkQuery = `
        SELECT * FROM users 
        WHERE (username = $1 OR email = $2) 
        AND id_user != $3
      `;
      const checkResult = await pool.query(checkQuery, [username, email, userId]);
      
      if (checkResult.rows.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Username or email already exists'
        });
      }
    }
    
    const updateQuery = `
      UPDATE users 
      SET 
        username = COALESCE($1, username),
        email = COALESCE($2, email)
      WHERE id_user = $3 
      RETURNING id_user, username, email, role
    `;
    
    const result = await pool.query(updateQuery, [username, email, userId]);
    
    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error: ' + error.message 
    });
  }
});

// ✅ CHANGE PASSWORD
app.put('/change-password', authMiddleware, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id;
    
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required'
      });
    }
    
    // Get current password
    const userQuery = 'SELECT password FROM users WHERE id_user = $1';
    const userResult = await pool.query(userQuery, [userId]);
    
    if (userResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    const currentHashedPassword = userResult.rows[0].password;
    
    // Verify current password
    const isValidPassword = await comparePassword(currentPassword, currentHashedPassword);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }
    
    // Hash new password
    const newHashedPassword = await bcrypt.hash(newPassword, 10);
    
    // Update password
    const updateQuery = 'UPDATE users SET password = $1 WHERE id_user = $2';
    await pool.query(updateQuery, [newHashedPassword, userId]);
    
    res.json({
      success: true,
      message: 'Password changed successfully'
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error: ' + error.message 
    });
  }
});

// ✅ REGISTER - Admin only
app.post('/register', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { username, email, password, role } = req.body;
    
    if (!username || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username, email and password are required'
      });
    }
    
    // Check if user already exists
    const checkQuery = 'SELECT * FROM users WHERE username = $1 OR email = $2';
    const checkResult = await pool.query(checkQuery, [username, email]);
    
    if (checkResult.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Username or email already exists'
      });
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    
    const insertQuery = `
      INSERT INTO users (username, email, password, role) 
      VALUES ($1, $2, $3, $4) 
      RETURNING id_user, username, email, role
    `;
    
    const result = await pool.query(insertQuery, [
      username,
      email,
      hashedPassword,
      role || 'cashier'
    ]);
    
    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error: ' + error.message 
    });
  }
});

// ✅ UPDATE USER (Admin only)
app.put('/users/:id', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { id } = req.params;
    const { username, email, role } = req.body;
    
    // Check if user exists
    const checkQuery = 'SELECT * FROM users WHERE id_user = $1';
    const checkResult = await pool.query(checkQuery, [id]);
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    // Check if username or email already exists (excluding current user)
    if (username || email) {
      const duplicateQuery = `
        SELECT * FROM users 
        WHERE (username = $1 OR email = $2) 
        AND id_user != $3
      `;
      const duplicateResult = await pool.query(duplicateQuery, [username, email, id]);
      
      if (duplicateResult.rows.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Username or email already exists'
        });
      }
    }
    
    const updateQuery = `
      UPDATE users 
      SET 
        username = COALESCE($1, username),
        email = COALESCE($2, email),
        role = COALESCE($3, role)
      WHERE id_user = $4 
      RETURNING id_user, username, email, role
    `;
    
    const result = await pool.query(updateQuery, [username, email, role, id]);
    
    res.json({
      success: true,
      message: 'User updated successfully',
      data: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error: ' + error.message 
    });
  }
});

// ✅ DEACTIVATE USER - Admin only
app.put('/deactivate-user', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { id } = req.body;
    
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'User ID is required'
      });
    }
    
    // Check if user exists
    const checkQuery = 'SELECT * FROM users WHERE id_user = $1';
    const checkResult = await pool.query(checkQuery, [id]);
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    // Deactivate user (update status or delete)
    const deactivateQuery = 'DELETE FROM users WHERE id_user = $1 RETURNING id_user';
    const result = await pool.query(deactivateQuery, [id]);
    
    res.json({
      success: true,
      message: 'User deactivated successfully',
      data: { deactivated_user: { id: result.rows[0].id_user } }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error: ' + error.message 
    });
  }
});

// ==================== PRODUCTS ROUTES ====================

// ✅ GET ALL PRODUCTS - Admin only
app.get('/products', authMiddleware, adminOnly, async (req, res) => {
  try {
    const query = `
      SELECT p.*, c.name_category 
      FROM products p 
      LEFT JOIN categories c ON p.id_category = c.id_category 
      ORDER BY p.id_product
    `;
    const result = await pool.query(query);
    
    res.json({
      success: true,
      message: 'Products retrieved successfully',
      data: result.rows
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error: ' + error.message 
    });
  }
});

// ✅ GET PRODUCTS FOR CASHIER (Available products with stock > 0)
app.get('/products/available', authMiddleware, adminOrCashier, async (req, res) => {
  try {
    const query = `
      SELECT 
        p.id_product, 
        p.name_product, 
        p.price, 
        p.stock,
        c.name_category
      FROM products p 
      LEFT JOIN categories c ON p.id_category = c.id_category 
      WHERE p.stock > 0
      ORDER BY p.name_product
    `;
    const result = await pool.query(query);
    
    res.json({
      success: true,
      message: 'Available products retrieved successfully',
      data: result.rows
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error: ' + error.message 
    });
  }
});

// ✅ GET PRODUCT BY ID - Admin only
app.get('/products/:id', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { id } = req.params;
    const query = `
      SELECT p.*, c.name_category 
      FROM products p 
      LEFT JOIN categories c ON p.id_category = c.id_category 
      WHERE p.id_product = $1
    `;
    const result = await pool.query(query, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Product retrieved successfully',
      data: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error: ' + error.message 
    });
  }
});

// ✅ STORE NEW PRODUCT - Admin only
app.post('/products', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { id_category, name_product, price, stock, description } = req.body;
    
    if (!name_product || !price || !id_category) {
      return res.status(400).json({
        success: false,
        message: 'Product name, price and category are required'
      });
    }
    
    const query = `
      INSERT INTO products (id_category, name_product, price, stock, description) 
      VALUES ($1, $2, $3, $4, $5) 
      RETURNING *
    `;
    const result = await pool.query(query, [
      id_category,
      name_product,
      price,
      stock || 0,
      description || null
    ]);
    
    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error: ' + error.message 
    });
  }
});

// ✅ MODIFY EXISTING PRODUCT - Admin only
app.put('/products/:id', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { id } = req.params;
    const { id_category, name_product, price, stock, description } = req.body;
    
    const checkQuery = 'SELECT * FROM products WHERE id_product = $1';
    const checkResult = await pool.query(checkQuery, [id]);
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }
    
    const query = `
      UPDATE products 
      SET 
        id_category = $1,
        name_product = $2,
        price = $3,
        stock = $4,
        description = $5
      WHERE id_product = $6 
      RETURNING *
    `;
    const result = await pool.query(query, [
      id_category || checkResult.rows[0].id_category,
      name_product || checkResult.rows[0].name_product,
      price || checkResult.rows[0].price,
      stock !== undefined ? stock : checkResult.rows[0].stock,
      description !== undefined ? description : checkResult.rows[0].description,
      id
    ]);
    
    res.json({
      success: true,
      message: 'Product updated successfully',
      data: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error: ' + error.message 
    });
  }
});

// ✅ DELETE EXISTING PRODUCT - Admin only
app.delete('/products/:id', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { id } = req.params;
    
    const checkQuery = 'SELECT * FROM products WHERE id_product = $1';
    const checkResult = await pool.query(checkQuery, [id]);
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }
    
    const deleteQuery = 'DELETE FROM products WHERE id_product = $1 RETURNING id_product, name_product';
    const result = await pool.query(deleteQuery, [id]);
    
    res.json({
      success: true,
      message: 'Product deleted successfully',
      data: {
        deleted_product: result.rows[0]
      }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error: ' + error.message 
    });
  }
});

// ==================== TRANSACTIONS ROUTES ====================

// ✅ GET ALL TRANSACTIONS - Cashier only
app.get('/transactions', authMiddleware, cashierOnly, async (req, res) => {
  try {
    const { start_date, end_date, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;
    
    let query = `
      SELECT t.*, u.username 
      FROM transactions t 
      LEFT JOIN users u ON t.id_user = u.id_user 
    `;
    
    let countQuery = `SELECT COUNT(*) FROM transactions t`;
    const queryParams = [];
    const countParams = [];
    
    if (start_date && end_date) {
      query += ` WHERE DATE(t.created_at) BETWEEN $1 AND $2`;
      countQuery += ` WHERE DATE(t.created_at) BETWEEN $1 AND $2`;
      queryParams.push(start_date, end_date);
      countParams.push(start_date, end_date);
    }
    
    query += ` ORDER BY t.created_at DESC LIMIT $${queryParams.length + 1} OFFSET $${queryParams.length + 2}`;
    queryParams.push(parseInt(limit), parseInt(offset));
    
    const [transactionsResult, countResult] = await Promise.all([
      pool.query(query, queryParams),
      pool.query(countQuery, countParams)
    ]);
    
    const total = parseInt(countResult.rows[0].count);
    const totalPages = Math.ceil(total / limit);
    
    res.json({
      success: true,
      message: 'Transactions retrieved successfully',
      data: {
        transactions: transactionsResult.rows,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages
        }
      }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error: ' + error.message 
    });
  }
});

// ✅ GET TRANSACTION BY ID - Cashier only
app.get('/transactions/:id', authMiddleware, cashierOnly, async (req, res) => {
  try {
    const { id } = req.params;
    const query = `
      SELECT t.*, u.username 
      FROM transactions t 
      LEFT JOIN users u ON t.id_user = u.id_user 
      WHERE t.id_transaction = $1
    `;
    const result = await pool.query(query, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Transaction retrieved successfully',
      data: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error: ' + error.message 
    });
  }
});

// ✅ GET TRANSACTION DETAILS WITH ITEMS - Cashier only
app.get('/transactions/:id/items', authMiddleware, cashierOnly, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Get transaction header
    const transactionQuery = `
      SELECT t.*, u.username 
      FROM transactions t 
      LEFT JOIN users u ON t.id_user = u.id_user 
      WHERE t.id_transaction = $1
    `;
    const transactionResult = await pool.query(transactionQuery, [id]);
    
    if (transactionResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found'
      });
    }
    
    // Get transaction items with product details
    const itemsQuery = `
      SELECT 
        ti.*,
        p.name_product,
        p.name_product as product_name
      FROM transaction_items ti
      LEFT JOIN products p ON ti.id_product = p.id_product
      WHERE ti.id_transaction = $1
      ORDER BY ti.id_item
    `;
    const itemsResult = await pool.query(itemsQuery, [id]);
    
    // Calculate summary
    const items = itemsResult.rows.map(item => ({
      ...item,
      subtotal: item.quantity * item.price
    }));
    
    const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
    const calculatedTotal = items.reduce((sum, item) => sum + item.subtotal, 0);
    
    res.json({
      success: true,
      message: 'Transaction items retrieved successfully',
      data: {
        transaction: transactionResult.rows[0],
        items: items,
        summary: {
          total_items: totalItems,
          total_amount: calculatedTotal,
          item_count: items.length
        }
      }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error: ' + error.message 
    });
  }
});

// ✅ GET MY TRANSACTIONS (transactions created by current user)
app.get('/my-transactions', authMiddleware, cashierOnly, async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;
    const userId = req.user.id;
    
    const query = `
      SELECT t.* 
      FROM transactions t 
      WHERE t.id_user = $1 
      ORDER BY t.created_at DESC 
      LIMIT $2 OFFSET $3
    `;
    
    const countQuery = `SELECT COUNT(*) FROM transactions WHERE id_user = $1`;
    
    const [transactionsResult, countResult] = await Promise.all([
      pool.query(query, [userId, parseInt(limit), parseInt(offset)]),
      pool.query(countQuery, [userId])
    ]);
    
    const total = parseInt(countResult.rows[0].count);
    const totalPages = Math.ceil(total / limit);
    
    res.json({
      success: true,
      message: 'My transactions retrieved successfully',
      data: {
        transactions: transactionsResult.rows,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages
        }
      }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error: ' + error.message 
    });
  }
});

// ✅ CREATE NEW TRANSACTION - Cashier only
app.post('/transactions', authMiddleware, cashierOnly, async (req, res) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    const { total_amount, payment_method, items } = req.body;
    
    if (!total_amount || !payment_method || !items || !Array.isArray(items)) {
      return res.status(400).json({
        success: false,
        message: 'Total amount, payment method and items are required'
      });
    }
    
    // Validate each item
    for (const item of items) {
      if (!item.id_product || !item.quantity || !item.price) {
        throw new Error('Each item must have id_product, quantity, and price');
      }
      
      if (item.quantity <= 0) {
        throw new Error('Quantity must be greater than 0');
      }
      
      // Check product stock
      const productQuery = 'SELECT name_product, stock FROM products WHERE id_product = $1';
      const productResult = await client.query(productQuery, [item.id_product]);
      
      if (productResult.rows.length === 0) {
        throw new Error(`Product with id ${item.id_product} not found`);
      }
      
      if (productResult.rows[0].stock < item.quantity) {
        throw new Error(`Insufficient stock for product: ${productResult.rows[0].name_product}`);
      }
    }
    
    // Insert transaction
    const transactionQuery = `
      INSERT INTO transactions (id_user, total_amount, payment_method, status) 
      VALUES ($1, $2, $3, $4) 
      RETURNING *
    `;
    const transactionResult = await client.query(transactionQuery, [
      req.user.id,
      total_amount,
      payment_method,
      'completed'
    ]);
    
    const transactionId = transactionResult.rows[0].id_transaction;
    
    // Array to store transaction items for response
    const transactionItems = [];
    
    // Insert transaction items and update stock
    for (const item of items) {
      const itemQuery = `
        INSERT INTO transaction_items (id_transaction, id_product, quantity, price) 
        VALUES ($1, $2, $3, $4)
        RETURNING *
      `;
      const itemResult = await client.query(itemQuery, [
        transactionId,
        item.id_product,
        item.quantity,
        item.price
      ]);
      
      // Update product stock
      const updateStockQuery = `
        UPDATE products 
        SET stock = stock - $1 
        WHERE id_product = $2
        RETURNING name_product
      `;
      const stockResult = await client.query(updateStockQuery, [item.quantity, item.id_product]);
      
      // Store item details for response
      transactionItems.push({
        id_item: itemResult.rows[0].id_item,
        id_product: item.id_product,
        name_product: stockResult.rows[0].name_product,
        quantity: item.quantity,
        price: item.price,
        subtotal: item.quantity * item.price
      });
    }
    
    await client.query('COMMIT');
    
    // Response with detailed items
    res.status(201).json({
      success: true,
      message: 'Transaction created successfully',
      data: {
        transaction: transactionResult.rows[0],
        items: transactionItems,
        summary: {
          total_items: items.length,
          total_amount: total_amount
        }
      }
    });
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Transaction error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Transaction failed: ' + error.message 
    });
  } finally {
    client.release();
  }
});

// ✅ UPDATE TRANSACTION - Cashier only
app.put('/transactions/:id', authMiddleware, cashierOnly, async (req, res) => {
  try {
    const { id } = req.params;
    const { payment_method, status } = req.body;
    
    const checkQuery = 'SELECT * FROM transactions WHERE id_transaction = $1';
    const checkResult = await pool.query(checkQuery, [id]);
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found'
      });
    }
    
    const query = `
      UPDATE transactions 
      SET payment_method = $1, status = $2 
      WHERE id_transaction = $3 
      RETURNING *
    `;
    const result = await pool.query(query, [
      payment_method || checkResult.rows[0].payment_method,
      status || checkResult.rows[0].status,
      id
    ]);
    
    res.json({
      success: true,
      message: 'Transaction updated successfully',
      data: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error: ' + error.message 
    });
  }
});

// ✅ GET DASHBOARD STATISTICS (Admin only)
app.get('/dashboard/stats', authMiddleware, adminOnly, async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    
    // Get total products
    const productsQuery = 'SELECT COUNT(*) as total_products, SUM(stock) as total_stock FROM products';
    const productsResult = await pool.query(productsQuery);
    
    // Get total categories
    const categoriesQuery = 'SELECT COUNT(*) as total_categories FROM categories';
    const categoriesResult = await pool.query(categoriesQuery);
    
    // Get total users
    const usersQuery = 'SELECT COUNT(*) as total_users FROM users';
    const usersResult = await pool.query(usersQuery);
    
    // Get today's transactions
    const todayTransactionsQuery = `
      SELECT COUNT(*) as today_transactions, COALESCE(SUM(total_amount), 0) as today_revenue 
      FROM transactions 
      WHERE DATE(created_at) = $1
    `;
    const todayTransactionsResult = await pool.query(todayTransactionsQuery, [today]);
    
    // Get total transactions and revenue
    const totalTransactionsQuery = `
      SELECT COUNT(*) as total_transactions, COALESCE(SUM(total_amount), 0) as total_revenue 
      FROM transactions
    `;
    const totalTransactionsResult = await pool.query(totalTransactionsQuery);
    
    // Get low stock products (stock < 10)
    const lowStockQuery = `
      SELECT COUNT(*) as low_stock_products 
      FROM products 
      WHERE stock < 10
    `;
    const lowStockResult = await pool.query(lowStockQuery);
    
    res.json({
      success: true,
      message: 'Dashboard statistics retrieved successfully',
      data: {
        products: productsResult.rows[0],
        categories: categoriesResult.rows[0],
        users: usersResult.rows[0],
        today: todayTransactionsResult.rows[0],
        total: totalTransactionsResult.rows[0],
        alerts: lowStockResult.rows[0]
      }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error: ' + error.message 
    });
  }
});

// ==================== REPORTS ROUTES (ADMIN ONLY) ====================

// ✅ GET SALES REPORT
app.get('/reports/sales', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { start_date, end_date, group_by = 'day' } = req.query;
    
    let query;
    let queryParams = [];
    
    if (start_date && end_date) {
      if (group_by === 'day') {
        query = `
          SELECT 
            DATE(created_at) as date,
            COUNT(*) as transaction_count,
            SUM(total_amount) as total_revenue,
            AVG(total_amount) as average_transaction
          FROM transactions
          WHERE DATE(created_at) BETWEEN $1 AND $2
          GROUP BY DATE(created_at)
          ORDER BY DATE(created_at)
        `;
      } else if (group_by === 'month') {
        query = `
          SELECT 
            TO_CHAR(created_at, 'YYYY-MM') as month,
            COUNT(*) as transaction_count,
            SUM(total_amount) as total_revenue,
            AVG(total_amount) as average_transaction
          FROM transactions
          WHERE created_at BETWEEN $1 AND $2
          GROUP BY TO_CHAR(created_at, 'YYYY-MM')
          ORDER BY TO_CHAR(created_at, 'YYYY-MM')
        `;
      } else {
        query = `
          SELECT 
            COUNT(*) as transaction_count,
            SUM(total_amount) as total_revenue,
            AVG(total_amount) as average_transaction
          FROM transactions
          WHERE DATE(created_at) BETWEEN $1 AND $2
        `;
      }
      queryParams = [start_date, end_date];
    } else {
      // Last 30 days by default
      if (group_by === 'day') {
        query = `
          SELECT 
            DATE(created_at) as date,
            COUNT(*) as transaction_count,
            SUM(total_amount) as total_revenue,
            AVG(total_amount) as average_transaction
          FROM transactions
          WHERE created_at >= CURRENT_DATE - INTERVAL '30 days'
          GROUP BY DATE(created_at)
          ORDER BY DATE(created_at)
        `;
      } else {
        query = `
          SELECT 
            COUNT(*) as transaction_count,
            SUM(total_amount) as total_revenue,
            AVG(total_amount) as average_transaction
          FROM transactions
          WHERE created_at >= CURRENT_DATE - INTERVAL '30 days'
        `;
      }
    }
    
    const result = await pool.query(query, queryParams);
    
    res.json({
      success: true,
      message: 'Sales report retrieved successfully',
      data: result.rows
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error: ' + error.message 
    });
  }
});

// ✅ GET TOP PRODUCTS REPORT
app.get('/reports/top-products', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { limit = 10, start_date, end_date } = req.query;
    
    let query = `
      SELECT 
        p.id_product,
        p.name_product,
        c.name_category,
        SUM(ti.quantity) as total_sold,
        SUM(ti.quantity * ti.price) as total_revenue,
        AVG(ti.price) as average_price
      FROM transaction_items ti
      JOIN products p ON ti.id_product = p.id_product
      LEFT JOIN categories c ON p.id_category = c.id_category
      JOIN transactions t ON ti.id_transaction = t.id_transaction
    `;
    
    const queryParams = [];
    
    if (start_date && end_date) {
      query += ` WHERE DATE(t.created_at) BETWEEN $1 AND $2`;
      queryParams.push(start_date, end_date);
    }
    
    query += `
      GROUP BY p.id_product, p.name_product, c.name_category
      ORDER BY total_sold DESC
      LIMIT $${queryParams.length + 1}
    `;
    queryParams.push(parseInt(limit));
    
    const result = await pool.query(query, queryParams);
    
    res.json({
      success: true,
      message: 'Top products report retrieved successfully',
      data: result.rows
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error: ' + error.message 
    });
  }
});

// ==================== TEST ROUTES ====================

app.get('/test', async (req, res) => {
  try {
    // Test database connection
    await pool.query('SELECT NOW()');
    
    res.json({ 
      success: true,
      message: 'Server and Database are working! 🚀',
      timestamp: new Date().toISOString(),
      database: 'Connected to PostgreSQL'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Database connection failed',
      error: error.message
    });
  }
});

// ✅ HEALTH CHECK
app.get('/health', async (req, res) => {
  try {
    const dbResult = await pool.query('SELECT NOW() as db_time');
    
    res.json({
      success: true,
      status: 'healthy',
      timestamp: new Date().toISOString(),
      database: {
        connected: true,
        time: dbResult.rows[0].db_time
      },
      uptime: process.uptime()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      status: 'unhealthy',
      error: error.message
    });
  }
});

// ✅ ROOT ENDPOINT
app.get('/', (req, res) => {
  res.json({ 
    success: true,
    message: 'API Toko Buku Ready! 📚',
    timestamp: new Date().toISOString(),
    database: 'PostgreSQL Database',
    version: '1.0.0',
    features: [
      'Authentication',
      'Categories Management',
      'Products Management', 
      'Transactions',
      'User Management',
      'Dashboard & Reports'
    ],
    endpoints: {
      auth: ['POST /auth/login', 'POST /auth/refresh-token', 'POST /auth/logout'],
      categories: ['GET /categories', 'POST /categories', 'PUT /categories/:id', 'DELETE /categories/:id'],
      products: ['GET /products', 'GET /products/available', 'POST /products', 'PUT /products/:id', 'DELETE /products/:id'],
      transactions: ['GET /transactions', 'POST /transactions', 'GET /transactions/:id', 'GET /transactions/:id/items', 'GET /my-transactions'],
      users: ['GET /users', 'GET /profile', 'PUT /profile', 'POST /register', 'PUT /change-password'],
      dashboard: ['GET /dashboard/stats'],
      reports: ['GET /reports/sales', 'GET /reports/top-products']
    }
  });
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server running: http://localhost:${PORT}`);
});