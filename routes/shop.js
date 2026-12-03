const express = require('express');
const db = require('../db');
const { requireUser, requireUserOrStaff } = require('../middleware/auth');

const router = express.Router();

// GET /products - List products
router.get('/products', async (_req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT id, name, price, image_path FROM products ORDER BY id ASC'
    );
    return res.json({ products: rows });
  } catch (err) {
    console.error('List products error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /products/:id - Product detail
router.get('/products/:id', async (req, res) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid product ID' });
    }

    const { rows } = await db.query(
      'SELECT id, name, price, image_path FROM products WHERE id = $1',
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    return res.json({ product: rows[0] });
  } catch (err) {
    console.error('Get product error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /orders - List logged-in customer's orders
router.get('/orders', requireUser, async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT id, user_id, total, notes, status FROM orders WHERE user_id = $1 ORDER BY id DESC',
      [req.user.id]
    );
    return res.json({ orders: rows });
  } catch (err) {
    console.error('List orders error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /order/:id - Return order details by ID
router.get('/order/:id', requireUserOrStaff, async (req, res) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid order ID' });
    }

    const { rows } = await db.query(
      `SELECT o.id, o.user_id, u.email AS customer_email, o.total, o.notes, o.status
       FROM orders o
       JOIN users u ON u.id = o.user_id
       WHERE o.id = $1`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    return res.json({ order: rows[0] });
  } catch (err) {
    console.error('Get order error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /checkout - Create an order from the current cart
router.post('/checkout', requireUser, async (req, res) => {
  try {
    const { items, notes } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Cart cannot be empty' });
    }

    // Validate items and compute total strictly from DB prices
    const quantities = new Map();
    for (const item of items) {
      const productId = Number.parseInt(item.productId, 10);
      const quantity = Number.parseInt(item.quantity, 10);
      if (!Number.isInteger(productId) || productId <= 0 || !Number.isInteger(quantity) || quantity <= 0 || quantity > 100) {
        return res.status(400).json({ error: 'Invalid cart item or quantity' });
      }
      quantities.set(productId, (quantities.get(productId) || 0) + quantity);
    }

    const productIds = Array.from(quantities.keys());
    const { rows: products } = await db.query(
      'SELECT id, name, price FROM products WHERE id = ANY($1::int[])',
      [productIds]
    );

    if (products.length !== productIds.length) {
      return res.status(400).json({ error: 'One or more products in your cart no longer exist' });
    }

    let total = 0;
    for (const product of products) {
      total += Number(product.price) * quantities.get(product.id);
    }
    total = Math.round(total * 100) / 100;

    const cleanNotes = typeof notes === 'string' ? notes.trim().slice(0, 1000) : null;

    const { rows } = await db.query(
      `INSERT INTO orders (user_id, total, notes, status)
       VALUES ($1, $2, $3, 'paid')
       RETURNING id, user_id, total, notes, status`,
      [req.user.id, total, cleanNotes || null]
    );

    return res.status(201).json({
      message: 'Checkout successful (simulated payment)',
      order: rows[0],
    });
  } catch (err) {
    console.error('Checkout error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
