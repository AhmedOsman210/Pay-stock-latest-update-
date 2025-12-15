import { create, findByEmail, updatePassword } from './models/User.js';

async function run() {
  const [, , email, password, name] = process.argv;
  if (!email || !password) {
    console.log('Usage: node ensure-admin.js <email> <password> [displayName]');
    process.exit(1);
  }

  try {
    console.log('Ensuring admin user for', email);
    const existing = await findByEmail(email);
    if (existing) {
      // update password
      const ok = await updatePassword(existing.id, password);
      if (ok) {
        console.log(`✅ Updated password for existing user id=${existing.id}, email=${email}`);
      } else {
        console.log('❌ Failed to update password for existing user');
        process.exit(1);
      }
    } else {
      const displayName = name || 'Admin User';
      const id = await create({ name: displayName, email, password, role: 'admin' });
      console.log(`✅ Created admin user with id=${id}, email=${email}`);
    }
    process.exit(0);
  } catch (err) {
    console.error('Error ensuring admin:', err);
    process.exit(1);
  }
}

run();
