import { query } from './pool.js';
import bcrypt from 'bcryptjs';

// Initialize database tables
export const initDatabase = async () => {
  try {
    console.log('🔄 Initializing database...');
    
    // Create users table
    await query(`
      CREATE TABLE IF NOT EXISTS users (
        id_user INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role ENUM('admin', 'cashier') DEFAULT 'cashier',
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        last_login TIMESTAMP NULL
      )
    `);
    
    // Create categories table
    await query(`
      CREATE TABLE IF NOT EXISTS categories (
        id_category INT AUTO_INCREMENT PRIMARY KEY,
        name_category VARCHAR(100) UNIQUE NOT NULL,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    // Create products table
    await query(`
      CREATE TABLE IF NOT EXISTS products (
        id_product INT AUTO_INCREMENT PRIMARY KEY,
        id_category INT,
        name_product VARCHAR(200) UNIQUE NOT NULL,
        price DECIMAL(10,2) NOT NULL,
        stock INT DEFAULT 0,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (id_category) REFERENCES categories(id_category) ON DELETE SET NULL
      )
    `);
    
    // Create transactions table
    await query(`
      CREATE TABLE IF NOT EXISTS transactions (
        id_transaction INT AUTO_INCREMENT PRIMARY KEY,
        id_user INT,
        total_amount DECIMAL(10,2) NOT NULL,
        payment_method ENUM('cash', 'credit_card', 'debit_card', 'e-wallet') DEFAULT 'cash',
        status ENUM('pending', 'completed', 'cancelled') DEFAULT 'completed',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (id_user) REFERENCES users(id_user)
      )
    `);
    
    // Create transaction_details table
    await query(`
      CREATE TABLE IF NOT EXISTS transaction_details (
        id_transaction_detail INT AUTO_INCREMENT PRIMARY KEY,
        id_transaction INT,
        id_product INT,
        quantity INT NOT NULL,
        price_per_unit DECIMAL(10,2) NOT NULL,
        subtotal DECIMAL(10,2) NOT NULL,
        FOREIGN KEY (id_transaction) REFERENCES transactions(id_transaction) ON DELETE CASCADE,
        FOREIGN KEY (id_product) REFERENCES products(id_product)
      )
    `);
    
    console.log('✅ Database tables created successfully!');
    
    // Insert default admin user if not exists
    const [users] = await query('SELECT id_user FROM users WHERE username = ?', ['admin']);
    if (users.length === 0) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await query(
        'INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)',
        ['admin', 'admin@tokobuku.com', hashedPassword, 'admin']
      );
      console.log('✅ Default admin user created (username: admin, password: admin123)');
    }
    
    // Insert default cashier user if not exists
    const [cashiers] = await query('SELECT id_user FROM users WHERE username = ?', ['kasir1']);
    if (cashiers.length === 0) {
      const hashedPassword = await bcrypt.hash('kasir123', 10);
      await query(
        'INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)',
        ['kasir1', 'kasir1@tokobuku.com', hashedPassword, 'cashier']
      );
      console.log('✅ Default cashier user created (username: kasir1, password: kasir123)');
    }
    
    // Insert sample categories if empty
    const [categoryCount] = await query('SELECT COUNT(*) as count FROM categories');
    if (categoryCount[0].count === 0) {
      await query(`
        INSERT INTO categories (name_category, description) VALUES
        ('Fiction', 'Novels and fictional stories'),
        ('Science', 'Scientific books and research'),
        ('Technology', 'Programming and tech books'),
        ('Business', 'Business and management books')
      `);
      console.log('✅ Sample categories inserted');
    }
    
    // Insert sample products if empty
    const [productCount] = await query('SELECT COUNT(*) as count FROM products');
    if (productCount[0].count === 0) {
      await query(`
        INSERT INTO products (id_category, name_product, price, stock, description) VALUES
        (2, 'Sains Modern untuk Pemula', 120000.00, 50, 'Buku sains untuk pemula'),
        (4, 'Kewirausahaan Digital', 135000.00, 55, 'Panduan kewirausahaan di era digital'),
        (1, 'Laskar Pelangi', 85000.00, 43, 'Novel inspiratif'),
        (3, 'Pemrograman Python Dasar', 175000.00, 76, 'Buku pemrograman Python untuk pemula')
      `);
      console.log('✅ Sample products inserted');
    }
    
    console.log('🎉 Database initialization completed!');
    
  } catch (error) {
    console.error('❌ Database initialization failed:', error.message);
    throw error;
  }
};