import { pool } from '../config/database.js';

export async function getAll() {
  const [rows] = await pool.execute(
    'SELECT id, name, description, is_active FROM categories WHERE is_active = TRUE ORDER BY name'
  );
  return rows;
}
