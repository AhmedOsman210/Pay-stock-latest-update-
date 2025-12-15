import fetch from 'node-fetch';

async function registerTestUser() {
  try {
    const response = await fetch('http://localhost:3001/api/auth/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: 'Admin User',
        email: 'admin@test.com',
        password: 'admin123',
        role: 'admin',
        phone: '123-456-7890',
        address: '123 Test Street'
      })
    });

    const data = await response.json();
    
    if (response.ok) {
      console.log('✅ Test user created successfully!');
      console.log('Login credentials:');
      console.log('Email: admin@test.com');
      console.log('Password: admin123');
    } else {
      console.log('❌ Registration failed:', data.error);
    }
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

registerTestUser();
