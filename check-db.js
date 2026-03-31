require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

async function checkDB() {
  try {
    console.log('🔍 Checking database...');
    
    // Test connection
    const conn = await pool.query('SELECT NOW()');
    console.log('✅ Database connection OK');
    
    // Check users table
    const users = await pool.query('SELECT COUNT(*) FROM users');
    console.log(`✅ Users table: ${users.rows[0].count} records`);
    
    // Check categories table  
    const categories = await pool.query('SELECT COUNT(*) FROM categories');
    console.log(`✅ Categories table: ${categories.rows[0].count} records`);
    
  } catch (error) {
    console.log('❌ Database error:', error.message);
  } finally {
    await pool.end();
  }
}

checkDB();