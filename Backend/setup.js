import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

async function setupDatabase() {
  let connection;
  try {
    console.log('🔧 Setting up PayStock database...');
    
    // First connect without database to create it
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || ''
    });
    
    console.log('✅ Connected to MySQL server');
    
    // Create database using query method (not execute)
    await connection.query(`CREATE DATABASE IF NOT EXISTS ${process.env.DB_NAME || 'poystock_db'}`);
    console.log('✅ Database created/verified');
    
    // Close and reconnect to the specific database
    await connection.end();
    
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'poystock_db'
    });
    
    console.log('✅ Connected to database');
    
    // Create tables
    await createTables(connection);
    
    // Insert default data
    await insertDefaultData(connection);
    
    console.log('✅ Database schema created successfully!');
    console.log('✅ Default data inserted!');
    console.log('\n📋 Default Admin Credentials:');
    console.log('Email: admin@paystock.com');
    console.log('Password: admin123');
    console.log('\n🚀 Database setup complete!');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Database setup failed:', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

async function createTables(connection) {
  console.log('📋 Creating tables...');
  
  // Users table
  await connection.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      role ENUM('admin', 'staff', 'customer') DEFAULT 'customer',
      phone VARCHAR(20),
      address TEXT,
      is_active BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);
  
  // Categories table
  await connection.query(`
    CREATE TABLE IF NOT EXISTS categories (
      id INT PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(255) NOT NULL,
      description TEXT,
      is_active BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);
  
  // Products table
  await connection.query(`
    CREATE TABLE IF NOT EXISTS products (
      id INT PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(255) NOT NULL,
      sku VARCHAR(100) UNIQUE NOT NULL,
      description TEXT,
      price DECIMAL(10, 2) NOT NULL,
      stock INT DEFAULT 0,
      low_stock_threshold INT DEFAULT 10,
      category_id INT,
      image_url VARCHAR(500),
      is_active BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES categories(id)
    )
  `);
  
  // Orders table
  await connection.query(`
    CREATE TABLE IF NOT EXISTS orders (
      id INT PRIMARY KEY AUTO_INCREMENT,
      order_number VARCHAR(50) UNIQUE NOT NULL,
      customer_id INT NULL,
      customer_name VARCHAR(255) NOT NULL,
      customer_email VARCHAR(255) NOT NULL,
      customer_phone VARCHAR(20),
      shipping_address TEXT,
      total_amount DECIMAL(10, 2) NOT NULL,
      status ENUM('pending', 'processing', 'shipped', 'delivered', 'cancelled', 'completed') DEFAULT 'pending',
      payment_status ENUM('pending', 'paid', 'failed', 'refunded') DEFAULT 'pending',
      payment_method VARCHAR(50),
      payment_reference VARCHAR(255),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES users(id)
    )
  `);
  
  // Order items table
  await connection.query(`
    CREATE TABLE IF NOT EXISTS order_items (
      id INT PRIMARY KEY AUTO_INCREMENT,
      order_id INT NOT NULL,
      product_id INT NOT NULL,
      product_name VARCHAR(255) NOT NULL,
      product_sku VARCHAR(100) NOT NULL,
      quantity INT NOT NULL,
      unit_price DECIMAL(10, 2) NOT NULL,
      total_price DECIMAL(10, 2) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id)
    )
  `);
  
  // Stock movements table
  await connection.query(`
    CREATE TABLE IF NOT EXISTS stock_movements (
      id INT PRIMARY KEY AUTO_INCREMENT,
      product_id INT NOT NULL,
      movement_type ENUM('in', 'out') NOT NULL,
      quantity INT NOT NULL,
      reference_type VARCHAR(50),
      reference_id INT,
      notes TEXT,
      created_by INT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (product_id) REFERENCES products(id),
      FOREIGN KEY (created_by) REFERENCES users(id)
    )
  `);
  
  console.log('✅ Tables created successfully');
}

async function insertDefaultData(connection) {
  console.log('📋 Inserting default data...');
  
  // Insert default categories
  await connection.query(`
    INSERT IGNORE INTO categories (name, description) VALUES
    ('Electronics', 'Electronic devices and accessories'),
    ('Clothing', 'Apparel and fashion items'),
    ('Books', 'Books and educational materials'),
    ('Home & Garden', 'Home improvement and garden supplies'),
    ('Sports', 'Sports equipment and accessories')
  `);
  
  // Insert default admin user (password: admin123)
  // First delete any existing admin user to avoid conflicts
  await connection.query(`DELETE FROM users WHERE email = 'admin@paystock.com'`);
  
  // Create proper password hash
  const bcrypt = await import('bcryptjs');
  const hashedPassword = await bcrypt.default.hash('admin123', 10);
  
  await connection.query(`
    INSERT INTO users (name, email, password, role, phone, address) VALUES
    ('Admin User', 'admin@paystock.com', ?, 'admin', '123-456-7890', '123 Admin Street')
  `, [hashedPassword]);
  
  // Insert sample products
  await connection.query(`
    INSERT IGNORE INTO products (name, sku, description, price, stock, low_stock_threshold, category_id) VALUES
    ('Laptop Computer', 'LAPTOP001', 'High-performance laptop for business and gaming', 999.99, 25, 5, 1),
    ('Wireless Mouse', 'MOUSE001', 'Ergonomic wireless mouse with long battery life', 29.99, 100, 20, 1),
    ('Cotton T-Shirt', 'SHIRT001', 'Comfortable cotton t-shirt in various colors', 19.99, 150, 30, 2),
    ('Programming Book', 'BOOK001', 'Complete guide to modern programming', 49.99, 50, 10, 3),
    ('Garden Tools Set', 'TOOLS001', 'Complete set of essential garden tools', 89.99, 30, 5, 4),
    ('Basketball', 'BALL001', 'Official size basketball for indoor/outdoor use', 39.99, 75, 15, 5)
  `);
  
  console.log('✅ Default data inserted successfully');
}

setupDatabase();
