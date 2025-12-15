import express from 'express';
import { create, findById, findBySku, getAll, update, updateStock, deleteProduct, getLowStockProducts, getStockMovements, getStockStats } from '../models/Product.js';
import * as Categories from '../models/Category.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = express.Router();

// Get all products
router.get('/', async (req, res) => {
  try {
    const filters = {
      category_id: req.query.category_id,
      search: req.query.search,
      low_stock: req.query.low_stock === 'true',
      limit: req.query.limit
    };

    const products = await getAll(filters);
    res.json({ products });
  } catch (error) {
    console.error('Get products error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all categories (public for form population)
router.get('/categories/all', async (req, res) => {
  try {
    const categories = await Categories.getAll();
    res.json({ categories });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get single product
router.get('/:id', async (req, res) => {
  try {
    const product = await findById(req.params.id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    res.json({ product });
  } catch (error) {
    console.error('Get product error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create new product (admin only)
router.post('/', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const { name, sku, description, price, stock, low_stock_threshold, category_id, image_url } = req.body;

    // Validate required fields
    if (!name || !sku || price === undefined || stock === undefined) {
      return res.status(400).json({ error: 'Missing required fields: name, sku, price, stock' });
    }

    // Validate data types
    if (typeof price !== 'number' || typeof stock !== 'number') {
      return res.status(400).json({ error: 'Price and stock must be numbers' });
    }

    // Check if SKU already exists
    const existingProduct = await findBySku(sku);
    if (existingProduct) {
      return res.status(400).json({ error: 'Product with this SKU already exists' });
    }

    const productId = await create({
      name, sku, description, price, stock, low_stock_threshold, category_id, image_url
    });

    const product = await findById(productId);
    res.status(201).json({
      message: 'Product created successfully',
      product
    });
  } catch (error) {
    console.error('Create product error:', error);
    console.error('Error details:', error.stack);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
});

// Update product (admin only)
router.put('/:id', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const { name, sku, description, price, stock, low_stock_threshold, category_id, image_url } = req.body;

    // Validate required fields
    if (!name || !sku || price === undefined || stock === undefined) {
      return res.status(400).json({ error: 'Missing required fields: name, sku, price, stock' });
    }

    // Validate data types
    if (typeof price !== 'number' || typeof stock !== 'number') {
      return res.status(400).json({ error: 'Price and stock must be numbers' });
    }

    // Check if SKU already exists for another product
    const existingProduct = await findBySku(sku);
    if (existingProduct && existingProduct.id !== parseInt(req.params.id)) {
      return res.status(400).json({ error: 'Product with this SKU already exists' });
    }

    const updated = await update(req.params.id, {
      name, sku, description, price, stock, low_stock_threshold, category_id, image_url
    });

    if (!updated) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const product = await findById(req.params.id);
    res.json({
      message: 'Product updated successfully',
      product
    });
  } catch (error) {
    console.error('Update product error:', error);
    console.error('Error details:', error.stack);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
});

// Update product stock (admin only)
router.put('/:id/stock', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const { stock, movement_type = 'adjustment' } = req.body;

    const updated = await updateStock(req.params.id, stock, movement_type);
    if (!updated) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const product = await findById(req.params.id);
    res.json({
      message: 'Stock updated successfully',
      product
    });
  } catch (error) {
    console.error('Update stock error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete product (admin only)
router.delete('/:id', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const deleted = await deleteProduct(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Product not found' });
    }

    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get low stock products
router.get('/alerts/low-stock', authenticateToken, async (req, res) => {
  try {
    const products = await getLowStockProducts();
    res.json({ products });
  } catch (error) {
    console.error('Get low stock products error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get stock movements for a product (admin only)
router.get('/:id/movements', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const limit = req.query.limit || 50;
    const movements = await getStockMovements(req.params.id, limit);
    res.json({ movements });
  } catch (error) {
    console.error('Get stock movements error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

// Stock stats for dashboard (admin only)
router.get('/stats/stock', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const { date_from, date_to } = req.query;
    const stats = await getStockStats(date_from, date_to);
    res.json({ stats });
  } catch (error) {
    console.error('Get stock stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});