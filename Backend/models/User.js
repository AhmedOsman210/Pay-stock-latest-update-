import { pool } from '../config/database.js';
import bcrypt from 'bcryptjs';

export async function create(userData) {
  const { name, email, password, role = 'customer', phone, address } = userData;
  const hashedPassword = await bcrypt.hash(password, 10);
  
  const [result] = await pool.execute(
    'INSERT INTO users (name, email, password, role, phone, address) VALUES (?, ?, ?, ?, ?, ?)',
    [name, email, hashedPassword, role, phone, address]
  );
  
  return result.insertId;
}

export async function findByEmail(email) {
  const [rows] = await pool.execute(
    'SELECT * FROM users WHERE email = ? AND is_active = TRUE',
    [email]
  );
  return rows[0];
}

export async function findByPhone(phone) {
  const [rows] = await pool.execute(
    'SELECT * FROM users WHERE phone = ? AND is_active = TRUE',
    [phone]
  );
  return rows[0];
}

export async function findById(id) {
  const [rows] = await pool.execute(
    'SELECT id, name, email, role, phone, address, created_at FROM users WHERE id = ? AND is_active = TRUE',
    [id]
  );
  return rows[0];
}

export async function update(id, userData) {
  const { name, email, phone, address } = userData;
  const [result] = await pool.execute(
    'UPDATE users SET name = ?, email = ?, phone = ?, address = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [name, email, phone, address, id]
  );
  return result.affectedRows > 0;
}

export async function updatePassword(id, newPassword) {
  const hashedPassword = await bcrypt.hash(newPassword, 10);
  const [result] = await pool.execute(
    'UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [hashedPassword, id]
  );
  return result.affectedRows > 0;
}

export async function verifyPassword(plainPassword, hashedPassword) {
  return await bcrypt.compare(plainPassword, hashedPassword);
}

export async function getAll(role = null) {
  let query = 'SELECT id, name, email, role, phone, created_at FROM users WHERE is_active = TRUE';
  const params = [];
  
  if (role) {
    query += ' AND role = ?';
    params.push(role);
  }
  
  query += ' ORDER BY created_at DESC';
  const [rows] = await pool.execute(query, params);
  return rows;
}

export async function deleteUser(id) {
  const [result] = await pool.execute(
    'UPDATE users SET is_active = FALSE WHERE id = ?',
    [id]
  );
  return result.affectedRows > 0;
}