import { pool } from './config/database.js';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
dotenv.config();

async function fixAdmin() {
  try {
    console.log('🔧 Fixing admin user authentication...');
    
    // Delete existing admin user
    await pool.execute('DELETE FROM users WHERE email = ?', ['admin@paystock.com']);
    
    // Create proper password hash for 'admin123'
    const hashedPassword = await bcrypt.hash('admin123', 10);
    
    // Insert admin user with correct hash
    await pool.execute(
      'INSERT INTO users (name, email, password, role, phone, address) VALUES (?, ?, ?, ?, ?, ?)',
      ['Admin User', 'admin@paystock.com', hashedPassword, 'admin', '123-456-7890', '123 Admin Street']
    );
    
    console.log('✅ Admin user fixed successfully!');
    console.log('📋 Login with:');
    console.log('Email: admin@paystock.com');
    console.log('Password: admin123');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

fixAdmin();
