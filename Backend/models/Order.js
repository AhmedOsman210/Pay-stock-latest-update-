import { pool } from '../config/database.js';

export async function create(orderData) {
  const { 
    order_number, customer_id, customer_name, customer_email, customer_phone, 
    shipping_address, total_amount, items, payment_method 
  } = orderData;
  
  const connection = await pool.getConnection();
  
  try {
    await connection.beginTransaction();
    
    // Create order
    const [orderResult] = await connection.execute(
      `INSERT INTO orders (order_number, customer_id, customer_name, customer_email, 
       customer_phone, shipping_address, total_amount, payment_method) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [order_number, customer_id, customer_name, customer_email, customer_phone, 
       shipping_address, total_amount, payment_method]
    );
    
    const orderId = orderResult.insertId;
    
    // Create order items and update stock
    for (const item of items) {
      // Check current stock for the product to ensure we don't go negative
      const [prodRows] = await connection.execute('SELECT stock FROM products WHERE id = ? FOR UPDATE', [item.product_id]);
      const currentStock = prodRows[0]?.stock ?? 0;
      if (item.quantity > currentStock) {
        // throw a controlled error so caller (route) can respond appropriately
        const err = new Error(`Insufficient stock for product id ${item.product_id}. Available: ${currentStock}, requested: ${item.quantity}`);
        err.code = 'INSUFFICIENT_STOCK';
        throw err;
      }
      // Insert order item
      await connection.execute(
        `INSERT INTO order_items (order_id, product_id, product_name, product_sku, 
         quantity, unit_price, total_price) 
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [orderId, item.product_id, item.product_name, item.product_sku, 
         item.quantity, item.unit_price, item.total_price]
      );
      
      // Update product stock
      await connection.execute(
        'UPDATE products SET stock = stock - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [item.quantity, item.product_id]
      );
      
      // Record stock movement
      await connection.execute(
        `INSERT INTO stock_movements (product_id, movement_type, quantity, 
         reference_type, reference_id) VALUES (?, 'out', ?, 'sale', ?)`,
        [item.product_id, item.quantity, orderId]
      );
    }
    
    await connection.commit();
    return orderId;
  } catch (error) {
    await connection.rollback();
    // rethrow so route can inspect error.code
    throw error;
  } finally {
    connection.release();
  }
}

export async function findById(id) {
  const [rows] = await pool.execute(
    'SELECT * FROM orders WHERE id = ?',
    [id]
  );
  
  if (rows.length === 0) return null;
  
  const order = rows[0];
  
  // Get order items
  const [items] = await pool.execute(
    'SELECT * FROM order_items WHERE order_id = ?',
    [id]
  );
  
  order.items = items;
  return order;
}

export async function findByOrderNumber(orderNumber) {
  const [rows] = await pool.execute(
    'SELECT * FROM orders WHERE order_number = ?',
    [orderNumber]
  );
  return rows[0];
}

export async function getAll(filters = {}) {
  let query = 'SELECT * FROM orders WHERE 1=1';
  const params = [];

  if (filters.status) {
    query += ' AND status = ?';
    params.push(filters.status);
  }

  if (filters.payment_status) {
    query += ' AND payment_status = ?';
    params.push(filters.payment_status);
  }

  if (filters.customer_id) {
    query += ' AND customer_id = ?';
    params.push(filters.customer_id);
  }

  if (filters.search) {
    query += ' AND (order_number LIKE ? OR customer_name LIKE ? OR customer_email LIKE ?)';
    const searchTerm = `%${filters.search}%`;
    params.push(searchTerm, searchTerm, searchTerm);
  }

  if (filters.date_from) {
    query += ' AND created_at >= ?';
    params.push(filters.date_from);
  }

  if (filters.date_to) {
    query += ' AND created_at <= ?';
    params.push(filters.date_to);
  }

  query += ' ORDER BY created_at DESC';

  if (filters.limit) {
    query += ' LIMIT ?';
    params.push(parseInt(filters.limit));
  }

  const [rows] = await pool.execute(query, params);
  
  // Get items for each order if requested
  if (filters.include_items) {
    for (const order of rows) {
      const [items] = await pool.execute(
        'SELECT * FROM order_items WHERE order_id = ?',
        [order.id]
      );
      order.items = items;
    }
  }
  
  return rows;
}

export async function updateStatus(id, status) {
  const [result] = await pool.execute(
    'UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [status, id]
  );
  return result.affectedRows > 0;
}

export async function updatePaymentStatus(id, paymentStatus, paymentReference = null) {
  const [result] = await pool.execute(
    'UPDATE orders SET payment_status = ?, payment_reference = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [paymentStatus, paymentReference, id]
  );
  return result.affectedRows > 0;
}

// Update editable order details (not items/amount)
export async function updateDetails(id, fields = {}) {
  const allowed = ['customer_name', 'customer_email', 'customer_phone', 'shipping_address', 'payment_method'];
  const sets = [];
  const params = [];
  for (const key of allowed) {
    if (Object.prototype.hasOwnProperty.call(fields, key)) {
      sets.push(`${key} = ?`);
      params.push(fields[key]);
    }
  }
  if (sets.length === 0) return false;
  const sql = `UPDATE orders SET ${sets.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;
  params.push(id);
  const [result] = await pool.execute(sql, params);
  return result.affectedRows > 0;
}

export async function getOrderItems(orderId) {
  const [rows] = await pool.execute(
    'SELECT * FROM order_items WHERE order_id = ?',
    [orderId]
  );
  return rows;
}

export async function generateOrderNumber() {
  const prefix = 'POS';
  const timestamp = Date.now().toString().slice(-8);
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `${prefix}${timestamp}${random}`;
}

export async function getOrderStats(dateFrom = null, dateTo = null) {
  let query = `
    SELECT 
      COUNT(*) as total_orders,
      SUM(CASE WHEN payment_status = 'paid' THEN total_amount ELSE 0 END) as total_revenue,
      AVG(CASE WHEN payment_status = 'paid' THEN total_amount ELSE NULL END) as avg_order_value,
      COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_orders,
      COUNT(CASE WHEN status = 'processing' THEN 1 END) as processing_orders,
      COUNT(CASE WHEN status = 'shipped' THEN 1 END) as shipped_orders,
  COUNT(CASE WHEN status = 'delivered' THEN 1 END) as delivered_orders,
  COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_orders
    FROM orders 
    WHERE 1=1
  `;
  const params = [];

  if (dateFrom) {
    query += ' AND created_at >= ?';
    params.push(dateFrom);
  }

  if (dateTo) {
    query += ' AND created_at <= ?';
    params.push(dateTo);
  }

  const [rows] = await pool.execute(query, params);
  return rows[0];
}

// Restock products when an order is cancelled
export async function restockOrderItems(orderId, createdBy = null) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Get order items
    const [items] = await connection.execute(
      'SELECT product_id, quantity FROM order_items WHERE order_id = ?'
      , [orderId]
    );

    for (const item of items) {
      // Increase stock back
      await connection.execute(
        'UPDATE products SET stock = stock + ? WHERE id = ?'
        , [item.quantity, item.product_id]
      );

      // Record stock movement
      await connection.execute(
        `INSERT INTO stock_movements (product_id, movement_type, quantity, reference_type, reference_id, created_by)
         VALUES (?, 'in', ?, 'order-cancelled', ?, ?)`
        , [item.product_id, item.quantity, orderId, createdBy]
      );
    }

    await connection.commit();
    return true;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}