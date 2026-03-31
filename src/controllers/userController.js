import bcrypt from 'bcryptjs';
import { query } from '../db/pool.js';

// Get logged in user profile
export const getProfile = async (req, res) => {
  try {
    console.log('👤 Fetching profile for user ID:', req.user.id);
    
    const users = await query(
      `SELECT 
        id_user, 
        username, 
        email, 
        role, 
        is_active,
        DATE_FORMAT(created_at, '%Y-%m-%d %H:%i:%s') as created_at,
        DATE_FORMAT(last_login, '%Y-%m-%d %H:%i:%s') as last_login
       FROM users 
       WHERE id_user = ?`,
      [req.user.id]
    );
    
    if (users.length === 0) {
      console.log('❌ User not found for ID:', req.user.id);
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    const user = users[0];
    console.log('✅ Profile found:', user.username);
    
    res.json({
      success: true,
      message: 'Profile retrieved successfully',
      data: user
    });
    
  } catch (error) {
    console.error('❌ Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get all users (Admin only)
export const getAllUsers = async (req, res) => {
  try {
    console.log('👥 Fetching all users...');
    
    const users = await query(
      `SELECT 
        id_user, 
        username, 
        email, 
        role, 
        is_active,
        DATE_FORMAT(created_at, '%Y-%m-%d %H:%i:%s') as created_at,
        DATE_FORMAT(last_login, '%Y-%m-%d %H:%i:%s') as last_login
       FROM users 
       ORDER BY created_at DESC`
    );
    
    console.log(`✅ Found ${users.length} users`);
    
    res.json({
      success: true,
      message: 'Users retrieved successfully',
      data: users
    });
    
  } catch (error) {
    console.error('❌ Get all users error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Register new user (Admin only)
export const registerUser = async (req, res) => {
  try {
    const { username, email, password, role } = req.body;
    
    console.log('📝 Registering new user:', { username, email, role });
    
    // Validation
    if (!username || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username, email and password are required'
      });
    }
    
    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid email format'
      });
    }
    
    // Password validation
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters'
      });
    }
    
    // Check if user already exists
    const existingUsers = await query(
      'SELECT id_user FROM users WHERE username = ? OR email = ?',
      [username, email]
    );
    
    if (existingUsers.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Username or email already exists'
      });
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Insert user
    const result = await query(
      'INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)',
      [username, email, hashedPassword, role || 'cashier']
    );
    
    // Get created user
    const newUsers = await query(
      `SELECT 
        id_user, 
        username, 
        email, 
        role, 
        is_active,
        DATE_FORMAT(created_at, '%Y-%m-%d %H:%i:%s') as created_at
       FROM users 
       WHERE id_user = ?`,
      [result.insertId]
    );
    
    console.log('✅ User registered successfully:', username);
    
    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: newUsers[0]
    });
    
  } catch (error) {
    console.error('❌ Register error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Deactivate user (Admin only)
export const deactivateUser = async (req, res) => {
  try {
    const { id } = req.body;
    
    console.log('🛑 Deactivating user ID:', id);
    
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'User ID is required'
      });
    }
    
    // Check if user exists
    const existingUsers = await query(
      'SELECT id_user, username FROM users WHERE id_user = ?',
      [id]
    );
    
    if (existingUsers.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    // Cannot deactivate yourself
    if (parseInt(id) === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'Cannot deactivate your own account'
      });
    }
    
    // Deactivate user (set is_active to false)
    await query(
      'UPDATE users SET is_active = FALSE WHERE id_user = ?',
      [id]
    );
    
    console.log('✅ User deactivated successfully:', existingUsers[0].username);
    
    res.json({
      success: true,
      message: 'User deactivated successfully',
      data: { deactivated_user: existingUsers[0] }
    });
    
  } catch (error) {
    console.error('❌ Deactivate error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};