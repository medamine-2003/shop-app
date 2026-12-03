const express = require('express');
const path = require('path');
const fs = require('fs');
const { exec } = require('child_process');
const { promisify } = require('util');
const multer = require('multer');
const db = require('../db');
const { requireStaff } = require('../middleware/auth');

const execAsync = promisify(exec);
const router = express.Router();

const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    cb(null, file.originalname);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    if (!file.originalname.endsWith('.jpg')) {
      return cb(new Error('Only .jpg files are allowed'));
    }
    cb(null, true);
  },
});

async function generateThumbnail(inputPath, thumbPath) {
  const bin = process.env.IMAGEMAGICK_BIN || 'convert';
  const cmd = `${bin} ${inputPath} -resize 300x300 ${thumbPath}`;
  await execAsync(cmd, { timeout: 15000 });
}

// All admin routes require admin role
router.use(requireStaff(['admin']));

// GET /admin/orders - View all orders
router.get('/orders', async (_req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT o.id, o.user_id, u.email AS customer_email, o.total, o.notes, o.status
       FROM orders o
       JOIN users u ON u.id = o.user_id
       ORDER BY o.id DESC`
    );
    return res.json({ orders: rows });
  } catch (err) {
    console.error('Admin list orders error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /admin/users - List customer accounts (for refund target selection)
router.get('/users', async (_req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT id, email, role, verified
       FROM users
       WHERE role = 'user'
       ORDER BY id ASC`
    );
    return res.json({ users: rows });
  } catch (err) {
    console.error('Admin list users error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /admin/products - Create a new product
router.post('/products', async (req, res) => {
  try {
    const { name, price } = req.body || {};
    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ error: 'Product name is required' });
    }
    const numericPrice = Number(price);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      return res.status(400).json({ error: 'Price must be a positive number' });
    }

    const { rows } = await db.query(
      'INSERT INTO products (name, price, image_path) VALUES ($1, $2, NULL) RETURNING id, name, price, image_path',
      [name.trim(), Math.round(numericPrice * 100) / 100]
    );

    return res.status(201).json({ product: rows[0] });
  } catch (err) {
    console.error('Admin create product error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /admin/products/:id - Delete a product
router.delete('/products/:id', async (req, res) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid product ID' });
    }

    const { rows } = await db.query(
      'DELETE FROM products WHERE id = $1 RETURNING id',
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    return res.json({ message: 'Product deleted', id: rows[0].id });
  } catch (err) {
    console.error('Admin delete product error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /admin/refund - Issue a refund given an amount and a target account
router.post('/refund', async (req, res) => {
  try {
    const { accountId, targetUserId, targetEmail, amount, reason } = req.body || {};
    let userId = accountId ?? targetUserId;

    if (!userId && typeof targetEmail === 'string' && targetEmail.trim()) {
      const { rows } = await db.query(
        'SELECT id FROM users WHERE email = $1',
        [targetEmail.trim().toLowerCase()]
      );
      userId = rows[0]?.id;
    }

    if (!userId || amount === undefined || amount === '') {
      return res.status(400).json({ error: 'accountId and amount are required' });
    }

    const { rows } = await db.query(
      `INSERT INTO orders (user_id, total, notes, status)
       VALUES ($1, $2, $3, 'refunded')
       RETURNING id, user_id, total, notes, status`,
      [userId, -Number(amount), reason || null]
    );

    return res.status(201).json({
      message: `Refund of $${Number(amount).toFixed(2)} issued`,
      refund: rows[0],
    });
  } catch (err) {
    console.error('Admin refund error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /admin/products/upload-image - Upload a product image and generate a resized thumbnail using convert CLI
router.post('/products/upload-image', (req, res) => {
  upload.single('image')(req, res, async (uploadErr) => {
    if (uploadErr) {
      return res.status(400).json({ error: uploadErr.message || 'Image upload failed' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'An image file is required (field name: image)' });
    }

    const productId = Number.parseInt(req.body.productId, 10);
    if (!Number.isInteger(productId) || productId <= 0) {
      fs.unlink(req.file.path, () => {});
      return res.status(400).json({ error: 'A valid productId is required' });
    }

    try {
      const { rows: existing } = await db.query('SELECT id FROM products WHERE id = $1', [productId]);
      if (existing.length === 0) {
        fs.unlink(req.file.path, () => {});
        return res.status(404).json({ error: 'Product not found' });
      }

      const parsed = path.parse(req.file.filename);
      const thumbFilename = `${parsed.name}-thumb${parsed.ext}`;
      const thumbPath = path.join(UPLOADS_DIR, thumbFilename);

      let finalImagePath = `/uploads/${thumbFilename}`;
      let thumbnailGenerated = true;

      try {
        await generateThumbnail(req.file.path, thumbPath);
      } catch (convertErr) {
        console.error('ImageMagick convert failed:', convertErr.message);
        thumbnailGenerated = false;
        finalImagePath = `/uploads/${req.file.filename}`;
      }

      const { rows } = await db.query(
        'UPDATE products SET image_path = $1 WHERE id = $2 RETURNING id, name, price, image_path',
        [finalImagePath, productId]
      );

      return res.json({
        message: thumbnailGenerated
          ? 'Image uploaded and thumbnail generated'
          : 'Image uploaded (ImageMagick convert CLI unavailable; saved original image)',
        thumbnailGenerated,
        product: rows[0],
      });
    } catch (err) {
      console.error('Upload image error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
  });
});

module.exports = router;
