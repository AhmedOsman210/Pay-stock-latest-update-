import { create } from './models/User.js';

async function createTestUser() {
  try {
    console.log('Creating test user...');
    
    const testUser = {
      name: 'Admin User',
      email: 'admin@test.com',
      password: 'admin123',
      role: 'admin',
      phone: '123-456-7890',
      address: '123 Test Street'
    };

    const userId = await create(testUser);
    console.log(`✅ Test user created successfully with ID: ${userId}`);
    console.log('Login credentials:');
    console.log('Email: admin@test.com');
    console.log('Password: admin123');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating test user:', error);
    process.exit(1);
  }
}

createTestUser();
