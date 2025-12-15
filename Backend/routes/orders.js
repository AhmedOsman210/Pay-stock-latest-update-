import express from 'express';
import { create, findById, findByOrderNumber, getAll, updateStatus, updatePaymentStatus, getOrderItems, generateOrderNumber, getOrderStats, restockOrderItems, updateDetails } from '../models/Order.js';
import { findByEmail, findByPhone } from '../models/User.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = express.Router();

// Get all orders
router.get('/', authenticateToken, async (req, res) => {
  try {
    const filters = {
      status: req.query.status,
      payment_status: req.query.payment_status,
      search: req.query.search,
      date_from: req.query.date_from,
      date_to: req.query.date_to,
      limit: req.query.limit,
      include_items: req.query.include_items === 'true'
    };

    // If user is customer, only show their orders
    if (req.user.role === 'customer') {
      filters.customer_id = req.user.userId;
    }

    const orders = await getAll(filters);
    res.json({ orders });
  } catch (error) {
    console.error('Get orders error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get single order
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const order = await findById(req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // Check if user can access this order
    if (req.user.role === 'customer' && order.customer_id !== req.user.userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json({ order });
  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create new order
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { customer_name, customer_email, customer_phone, shipping_address, items, payment_method } = req.body;

    // Calculate total amount
    const total_amount = items.reduce((sum, item) => sum + (item.unit_price * item.quantity), 0);

    // Generate order number
    const order_number = await generateOrderNumber();

    // Prevent guest/admin from creating orders using contact details that belong to another registered user
    if (req.user.role !== 'customer') {
      const existingByEmail = customer_email ? await findByEmail(customer_email) : null;
      const existingByPhone = customer_phone ? await findByPhone(customer_phone) : null;
      if (existingByEmail || existingByPhone) {
        return res.status(400).json({ error: 'Email or phone number already exists' });
      }
    }

    const orderData = {
      order_number,
      customer_id: req.user.role === 'customer' ? req.user.userId : null,
      customer_name,
      customer_email,
      customer_phone,
      shipping_address,
      total_amount,
      items,
      payment_method
    };

    const orderId = await create(orderData);
    const order = await findById(orderId);

    res.status(201).json({
      message: 'Order created successfully',
      order
    });
  } catch (error) {
    console.error('Create order error:', error);
    if (error && error.code === 'INSUFFICIENT_STOCK') {
      return res.status(400).json({ error: 'Insufficient stock for one or more products', details: error.message });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update order details (admin only)
router.put('/:id', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const fields = (({ customer_name, customer_email, customer_phone, shipping_address, payment_method }) => ({ customer_name, customer_email, customer_phone, shipping_address, payment_method }))(req.body);
    const updated = await updateDetails(req.params.id, fields);
    if (!updated) {
      return res.status(400).json({ error: 'No valid fields to update or order not found' });
    }
    const order = await findById(req.params.id);
    res.json({ message: 'Order updated successfully', order });
  } catch (error) {
    console.error('Update order details error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update order status (admin only)
router.put('/:id/status', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const { status } = req.body;
    
    const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled', 'completed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const updated = await updateStatus(req.params.id, status);
    if (!updated) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // If order is marked completed, set payment_status to paid automatically
    if (status === 'completed') {
      try {
        await updatePaymentStatus(req.params.id, 'paid', null);
      } catch (e) {
        console.error('Auto set payment to paid on completed failed:', e);
      }
    }

    // If order is cancelled, refund if previously paid and restock items
    if (status === 'cancelled') {
      try {
        // Check current payment status
        const existing = await findById(req.params.id);
        if (existing && existing.payment_status === 'paid') {
          await updatePaymentStatus(req.params.id, 'refunded', null);
        }
        await restockOrderItems(req.params.id, req.user?.userId || null);
      } catch (e) {
        console.error('Restock on cancellation failed:', e);
      }
    }

    const order = await findById(req.params.id);
    res.json({
      message: 'Order status updated successfully',
      order
    });
  } catch (error) {
    console.error('Update order status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update payment status (admin only)
router.put('/:id/payment', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const { payment_status, payment_reference } = req.body;
    
    const validStatuses = ['pending', 'paid', 'failed', 'refunded'];
    if (!validStatuses.includes(payment_status)) {
      return res.status(400).json({ error: 'Invalid payment status' });
    }

    const updated = await updatePaymentStatus(req.params.id, payment_status, payment_reference);
    if (!updated) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // If payment marked as paid, automatically mark the order as completed
    if (payment_status === 'paid') {
      try {
        await updateStatus(req.params.id, 'completed');
      } catch (e) {
        console.error('Auto set order status to completed on payment paid failed:', e);
      }
    }

    const order = await findById(req.params.id);
    res.json({
      message: 'Payment status updated successfully',
      order
    });
  } catch (error) {
    console.error('Update payment status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get order statistics (admin only)
router.get('/stats/overview', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const { date_from, date_to } = req.query;
    const stats = await getOrderStats(date_from, date_to);
    res.json({ stats });
  } catch (error) {
    console.error('Get order stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;