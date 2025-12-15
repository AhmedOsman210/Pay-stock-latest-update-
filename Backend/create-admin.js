import { create } from './models/User.js';

async function createAdmin() {
  try {
    const email = process.env.ADMIN_EMAIL || 'admin2@test.com';
    const password = process.env.ADMIN_PASS || 'ChangeMe123!';
    const name = process.env.ADMIN_NAME || 'Admin User';

    console.log('Creating admin user...');
    const id = await create({
      name,
      email,
      password,
      role: 'admin',
      phone: process.env.ADMIN_PHONE || null,
      address: process.env.ADMIN_ADDRESS || null,
    });

    console.log(`✅ Admin user created with ID: ${id}`);
    console.log('Login credentials:');
    console.log(`Email: ${email}`);
    console.log(`Password: ${password}`);
    process.exit(0);
  } catch (err) {
    console.error('Error creating admin:', err);
    process.exit(1);
  }
}

createAdmin();
