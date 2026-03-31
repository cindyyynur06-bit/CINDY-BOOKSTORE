const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db/pool');

// Use a proper storage solution in production (Redis, database, etc.)
const refreshTokens = new Map();

// Rate limiting store (in production, use Redis)
const loginAttempts = new Map();
const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_TIMEOUT_MINUTES = 15;

// Input validation middleware
const validateLoginInput = (req, res, next) => {
  const { username, password } = req.body;
  
  if (!username || !password) {
    return res.status(400).json({
      success: false,
      error: 'Username and password are required'
    });
  }

  if (typeof username !== 'string' || typeof password !== 'string') {
    return res.status(400).json({
      success: false,
      error: 'Invalid input format'
    });
  }

  if (username.length < 3 || username.length > 50) {
    return res.status(400).json({
      success: false,
      error: 'Username must be between 3 and 50 characters'
    });
  }

  if (password.length < 6) {
    return res.status(400).json({
      success: false,
      error: 'Password must be at least 6 characters'
    });
  }

  next();
};

// Check rate limiting
const checkRateLimit = (req, res, next) => {
  const { username } = req.body;
  const clientIP = req.ip || req.connection.remoteAddress;
  const key = username || clientIP;

  const attempt = loginAttempts.get(key);
  const now = Date.now();

  if (attempt) {
    const { count, firstAttempt } = attempt;
    
    // Reset counter if timeout period has passed
    if (now - firstAttempt > LOGIN_TIMEOUT_MINUTES * 60 * 1000) {
      loginAttempts.delete(key);
      return next();
    }

    if (count >= MAX_LOGIN_ATTEMPTS) {
      return res.status(429).json({
        success: false,
        error: `Too many login attempts. Please try again in ${LOGIN_TIMEOUT_MINUTES} minutes.`
      });
    }
  }

  next();
};

// Login dengan validasi database dan rate limiting
router.post('/login', validateLoginInput, checkRateLimit, async (req, res) => {
  const { username, password } = req.body;
  const clientIP = req.ip || req.connection.remoteAddress;
  const key = username || clientIP;

  try {
    // Cari user di database dengan select specific columns (exclude password initially)
    const user = await pool.query(
      `SELECT id, username, email, password, role, full_name, is_active, 
              created_at, last_login, login_attempts
       FROM users WHERE username = $1`,
      [username]
    );

    if (user.rows.length === 0) {
      updateLoginAttempts(key, false);
      // Use generic message to prevent user enumeration
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }

    const userData = user.rows[0];

    // Check if account is active
    if (!userData.is_active) {
      return res.status(403).json({
        success: false,
        error: 'Account is deactivated. Please contact administrator.'
      });
    }

    // Check if account is locked due to too many attempts
    if (userData.login_attempts >= MAX_LOGIN_ATTEMPTS) {
      const lockTime = LOGIN_TIMEOUT_MINUTES * 60 * 1000;
      return res.status(429).json({
        success: false,
        error: `Account temporarily locked due to too many failed attempts. Please try again later.`
      });
    }

    // Verifikasi password
    const validPassword = await bcrypt.compare(password, userData.password);
    if (!validPassword) {
      // Update login attempts in database
      await pool.query(
        'UPDATE users SET login_attempts = login_attempts + 1, updated_at = NOW() WHERE id = $1',
        [userData.id]
      );
      
      updateLoginAttempts(key, false);
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }

    // Reset login attempts on successful login
    await pool.query(
      'UPDATE users SET login_attempts = 0, last_login = NOW(), updated_at = NOW() WHERE id = $1',
      [userData.id]
    );

    updateLoginAttempts(key, true);

    // Generate tokens with more secure settings
    const accessToken = jwt.sign(
      { 
        id: userData.id,
        username: userData.username, 
        email: userData.email,
        role: userData.role,
        type: 'access'
      },
      process.env.JWT_ACCESS_SECRET,
      { 
        expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
        issuer: process.env.JWT_ISSUER || 'your-app-name',
        audience: process.env.JWT_AUDIENCE || 'your-app-name'
      }
    );
    
    const refreshToken = jwt.sign(
      { 
        id: userData.id,
        username: userData.username,
        type: 'refresh'
      },
      process.env.JWT_REFRESH_SECRET,
      { 
        expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
        issuer: process.env.JWT_ISSUER || 'your-app-name',
        audience: process.env.JWT_AUDIENCE || 'your-app-name'
      }
    );

    // Store refresh token with metadata
    const tokenData = {
      token: refreshToken,
      userId: userData.id,
      ipAddress: clientIP,
      userAgent: req.get('User-Agent'),
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + (7 * 24 * 60 * 60 * 1000)) // 7 days
    };
    
    refreshTokens.set(refreshToken, tokenData);

    // Remove password from response
    const { password: _, ...userWithoutPassword } = userData;

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: userWithoutPassword,
        access_token: accessToken,
        refresh_token: refreshToken,
        expires_in: process.env.JWT_ACCESS_EXPIRES_IN || 900 // 15 minutes in seconds
      }
    });
    
  } catch (error) {
    console.error('Login error:', error);
    
    // Don't reveal internal error details
    const errorMessage = process.env.NODE_ENV === 'development' 
      ? error.message 
      : 'Internal server error';

    res.status(500).json({
      success: false,
      error: errorMessage
    });
  }
});

// Helper function to update login attempts
function updateLoginAttempts(key, success) {
  const now = Date.now();
  
  if (success) {
    loginAttempts.delete(key);
    return;
  }

  const attempt = loginAttempts.get(key);
  
  if (attempt) {
    attempt.count += 1;
    if (attempt.count >= MAX_LOGIN_ATTEMPTS) {
      attempt.firstAttempt = now;
    }
  } else {
    loginAttempts.set(key, {
      count: 1,
      firstAttempt: now
    });
  }

  // Cleanup old entries periodically
  if (Math.random() < 0.1) { // 10% chance on each request
    cleanupOldAttempts();
  }
}

function cleanupOldAttempts() {
  const now = Date.now();
  const timeout = LOGIN_TIMEOUT_MINUTES * 60 * 1000;
  
  for (const [key, attempt] of loginAttempts.entries()) {
    if (now - attempt.firstAttempt > timeout) {
      loginAttempts.delete(key);
    }
  }
}

// Refresh token endpoint dengan validasi tambahan
router.post('/refresh-token', async (req, res) => {
  try {
    const { refresh_token } = req.body;
    
    if (!refresh_token) {
      return res.status(400).json({
        success: false,
        error: 'Refresh token is required'
      });
    }
    
    // Check if refresh token exists in storage
    const tokenData = refreshTokens.get(refresh_token);
    if (!tokenData) {
      return res.status(403).json({
        success: false,
        error: 'Invalid refresh token'
      });
    }

    // Check if token is expired
    if (tokenData.expiresAt < new Date()) {
      refreshTokens.delete(refresh_token);
      return res.status(403).json({
        success: false,
        error: 'Refresh token expired'
      });
    }
    
    jwt.verify(refresh_token, process.env.JWT_REFRESH_SECRET, async (err, decoded) => {
      if (err) {
        refreshTokens.delete(refresh_token);
        return res.status(403).json({
          success: false,
          error: 'Invalid or expired refresh token'
        });
      }

      // Verify user still exists and is active
      try {
        const user = await pool.query(
          'SELECT id, username, email, role, is_active FROM users WHERE id = $1 AND is_active = true',
          [decoded.id]
        );

        if (user.rows.length === 0) {
          refreshTokens.delete(refresh_token);
          return res.status(403).json({
            success: false,
            error: 'User no longer exists or is inactive'
          });
        }

        const userData = user.rows[0];
        
        const newAccessToken = jwt.sign(
          { 
            id: userData.id,
            username: userData.username,
            email: userData.email,
            role: userData.role,
            type: 'access'
          },
          process.env.JWT_ACCESS_SECRET,
          { 
            expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
            issuer: process.env.JWT_ISSUER || 'your-app-name',
            audience: process.env.JWT_AUDIENCE || 'your-app-name'
          }
        );
        
        res.json({
          success: true,
          message: 'Access token refreshed successfully',
          data: {
            access_token: newAccessToken,
            expires_in: process.env.JWT_ACCESS_EXPIRES_IN || 900
          }
        });
        
      } catch (dbError) {
        console.error('Database error during token refresh:', dbError);
        return res.status(500).json({
          success: false,
          error: 'Internal server error'
        });
      }
    });
    
  } catch (error) {
    console.error('Refresh token error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

// Logout endpoint dengan cleanup
router.post('/logout', (req, res) => {
  try {
    const { refresh_token } = req.body;
    
    if (refresh_token) {
      refreshTokens.delete(refresh_token);
    }
    
    res.json({
      success: true,
      message: 'Logout successful'
    });
    
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

// Logout all devices (revoke all refresh tokens for user)
router.post('/logout-all', async (req, res) => {
  try {
    const { refresh_token } = req.body;
    
    if (!refresh_token) {
      return res.status(400).json({
        success: false,
        error: 'Refresh token is required'
      });
    }

    // Verify the token to get user ID
    jwt.verify(refresh_token, process.env.JWT_REFRESH_SECRET, (err, decoded) => {
      if (err) {
        return res.status(403).json({
          success: false,
          error: 'Invalid token'
        });
      }

      // Remove all refresh tokens for this user
      for (const [token, data] of refreshTokens.entries()) {
        if (data.userId === decoded.id) {
          refreshTokens.delete(token);
        }
      }

      res.json({
        success: true,
        message: 'Logged out from all devices'
      });
    });
    
  } catch (error) {
    console.error('Logout all error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

// Cleanup expired tokens periodically (basic implementation)
setInterval(() => {
  const now = new Date();
  for (const [token, data] of refreshTokens.entries()) {
    if (data.expiresAt < now) {
      refreshTokens.delete(token);
    }
  }
}, 60 * 60 * 1000); // Run every hour

module.exports = router;