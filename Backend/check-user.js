import { pool } from './config/database.js';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
dotenv.config();

async function checkUser() {
  try {
    console.log('🔍 Checking admin user...');
    
    // Check if user exists
    const [users] = await pool.execute(
      'SELECT id, name, email, password, role FROM users WHERE email = ?',
      ['admin@paystock.com']
    );
    
    if (users.length === 0) {
      console.log('❌ Admin user not found. Creating new admin user...');
      
      // Create admin user with correct password hash
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await pool.execute(
        'INSERT INTO users (name, email, password, role, phone, address) VALUES (?, ?, ?, ?, ?, ?)',
        ['Admin User', 'admin@paystock.com', hashedPassword, 'admin', '123-456-7890', '123 Admin Street']
      );
      
      console.log('✅ Admin user created successfully!');
    } else {
      const user = users[0];
      console.log('✅ Admin user found:', {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      });
      
      // Test password verification
      const isValidPassword = await bcrypt.compare('admin123', user.password);
      console.log('🔐 Password test:', isValidPassword ? '✅ Valid' : '❌ Invalid');
      
      if (!isValidPassword) {
        console.log('🔧 Fixing password hash...');
        const hashedPassword = await bcrypt.hash('admin123', 10);
        await pool.execute(
          'UPDATE users SET password = ? WHERE email = ?',
          [hashedPassword, 'admin@paystock.com']
        );
        console.log('✅ Password updated successfully!');
      }
    }
    
    console.log('\n📋 Login Credentials:');
    console.log('Email: admin@paystock.com');
    console.log('Password: admin123');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

checkUser();
