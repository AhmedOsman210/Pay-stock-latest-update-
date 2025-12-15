import { pool } from '../config/database.js';

export async function create(productData) {
  // Required fields (validated in route)
  const name = productData.name;
  const sku = productData.sku;
  const price = productData.price;
  const stock = productData.stock;

  // Optional fields: coalesce undefined to SQL NULL or sensible default
  const description = productData.description ?? null;
  const low_stock_threshold = productData.low_stock_threshold ?? 10;
  const category_id = productData.category_id ?? null;
  const image_url = productData.image_url ?? null;

  const [result] = await pool.execute(
    `INSERT INTO products (name, sku, description, price, stock, low_stock_threshold, category_id, image_url) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [name, sku, description, price, stock, low_stock_threshold, category_id, image_url]
  );
  
  return result.insertId;
}

export async function findById(id) {
  const [rows] = await pool.execute(
    `SELECT p.*, c.name as category_name 
     FROM products p 
     LEFT JOIN categories c ON p.category_id = c.id 
     WHERE p.id = ? AND p.is_active = TRUE`,
    [id]
  );
  return rows[0];
}

export async function findBySku(sku) {
  const [rows] = await pool.execute(
    'SELECT * FROM products WHERE sku = ? AND is_active = TRUE',
    [sku]
  );
  return rows[0];
}

export async function getAll(filters = {}) {
  let query = `
    SELECT p.*, c.name as category_name 
    FROM products p 
    LEFT JOIN categories c ON p.category_id = c.id 
    WHERE p.is_active = TRUE
  `;
  const params = [];

  if (filters.category_id) {
    query += ' AND p.category_id = ?';
    params.push(filters.category_id);
  }

  if (filters.search) {
    query += ' AND (p.name LIKE ? OR p.sku LIKE ? OR p.description LIKE ?)';
    const searchTerm = `%${filters.search}%`;
    params.push(searchTerm, searchTerm, searchTerm);
  }

  if (filters.low_stock) {
    query += ' AND p.stock <= p.low_stock_threshold';
  }

  query += ' ORDER BY p.created_at DESC';

  if (filters.limit) {
    query += ' LIMIT ?';
    params.push(parseInt(filters.limit));
  }

  const [rows] = await pool.execute(query, params);
  return rows;
}

export async function update(id, productData) {
  // Required fields (validated in route)
  const name = productData.name;
  const sku = productData.sku;
  const price = productData.price;
  const stock = productData.stock;

  // Optional fields: coalesce undefined to SQL NULL or sensible default
  const description = productData.description ?? null;
  const low_stock_threshold = productData.low_stock_threshold ?? 10;
  const category_id = productData.category_id ?? null;
  const image_url = productData.image_url ?? null;
  
  const [result] = await pool.execute(
    `UPDATE products 
     SET name = ?, sku = ?, description = ?, price = ?, stock = ?, 
         low_stock_threshold = ?, category_id = ?, image_url = ?, updated_at = CURRENT_TIMESTAMP 
     WHERE id = ?`,
    [name, sku, description, price, stock, low_stock_threshold, category_id, image_url, id]
  );
  
  return result.affectedRows > 0;
}

export async function updateStock(id, newStock, movementType = 'adjustment', reference = null) {
  const connection = await pool.getConnection();
  
  try {
    await connection.beginTransaction();
    // Validate newStock is not negative
    if (typeof newStock !== 'number' || newStock < 0) {
      const err = new Error('Stock value must be a non-negative number');
      err.code = 'INVALID_STOCK_VALUE';
      throw err;
    }

    // Read current stock under transaction to compute movement and avoid races
    const [productRows] = await connection.execute('SELECT stock FROM products WHERE id = ? FOR UPDATE', [id]);
    if (!productRows || productRows.length === 0) {
      const err = new Error('Product not found');
      err.code = 'PRODUCT_NOT_FOUND';
      throw err;
    }
    const oldStock = Number(productRows[0].stock || 0);

    const quantity = newStock - oldStock;

    // Prevent decreasing below zero
    if (newStock < 0) {
      const err = new Error('Insufficient stock: resulting stock would be negative');
      err.code = 'INSUFFICIENT_STOCK';
      throw err;
    }

    // Update product stock
    const [result] = await connection.execute(
      'UPDATE products SET stock = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [newStock, id]
    );

    // Record stock movement if there's a change
    if (quantity !== 0) {
      await connection.execute(
        `INSERT INTO stock_movements (product_id, movement_type, quantity, reference_type, reference_id) 
         VALUES (?, ?, ?, ?, ?)`,
        [id, quantity > 0 ? 'in' : 'out', Math.abs(quantity), movementType, reference]
      );
    }
    
    await connection.commit();
    return result.affectedRows > 0;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function deleteProduct(id) {
  const [result] = await pool.execute(
    'UPDATE products SET is_active = FALSE WHERE id = ?',
    [id]
  );
  return result.affectedRows > 0;
}

export async function getLowStockProducts() {
  const [rows] = await pool.execute(
    `SELECT p.*, c.name as category_name 
     FROM products p 
     LEFT JOIN categories c ON p.category_id = c.id 
     WHERE p.stock <= p.low_stock_threshold AND p.is_active = TRUE 
     ORDER BY p.stock ASC`
  );
  return rows;
}

export async function getStockMovements(productId, limit = 50) {
  const [rows] = await pool.execute(
    `SELECT sm.*, u.name as created_by_name 
     FROM stock_movements sm 
     LEFT JOIN users u ON sm.created_by = u.id 
     WHERE sm.product_id = ? 
     ORDER BY sm.created_at DESC 
     LIMIT ?`,
    [productId, limit]
  );
  return rows;
}

// Aggregate stock movement statistics in a date range
export async function getStockStats(dateFrom = null, dateTo = null) {
  let sql = `
    SELECT 
      COUNT(*) as total_movements,
      SUM(CASE WHEN movement_type = 'in' THEN quantity ELSE 0 END) as stock_in,
      SUM(CASE WHEN movement_type = 'out' THEN quantity ELSE 0 END) as stock_out
    FROM stock_movements
    WHERE 1=1
  `;
  const params = [];

  if (dateFrom) {
    sql += ' AND created_at >= ?';
    params.push(dateFrom);
  }

  if (dateTo) {
    sql += ' AND created_at <= ?';
    params.push(dateTo);
  }

  const [rows] = await pool.execute(sql, params);
  // Coalesce nulls to 0
  const row = rows[0] || {};
  return {
    total_movements: Number(row.total_movements || 0),
    stock_in: Number(row.stock_in || 0),
    stock_out: Number(row.stock_out || 0)
  };
}