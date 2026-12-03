const express = require('express');
const bcrypt = require('bcrypt');
const db = require('../db');
const { requireStaff } = require('../middleware/auth');

const router = express.Router();
const SALT_ROUNDS = 10;

// GET /support/profile - View logged-in staff account profile fields
router.get('/profile', requireStaff(['support', 'admin']), async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT id, email, role, verified FROM users WHERE id = $1',
      [req.staff.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Staff account not found' });
    }
    return res.json({ profile: rows[0] });
  } catch (err) {
    console.error('Get staff profile error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /support/update-profile - Update logged-in staff account's profile fields
router.post('/update-profile', requireStaff(['support', 'admin']), async (req, res) => {
  try {
    const { rows: existing } = await db.query(
      'SELECT id, email, password_hash, role, verified FROM users WHERE id = $1',
      [req.staff.id]
    );

    if (existing.length === 0) {
      return res.status(404).json({ error: 'Staff account not found' });
    }

    const user = Object.assign({}, existing[0], req.body || {});

    if (req.body && req.body.password) {
      user.password_hash = await bcrypt.hash(req.body.password, SALT_ROUNDS);
    }

    const { rows } = await db.query(
      `UPDATE users
       SET email = $1, password_hash = $2, role = $3, verified = $4
       WHERE id = $5
       RETURNING id, email, role, verified`,
      [user.email, user.password_hash, user.role, user.verified, req.staff.id]
    );

    return res.json({
      message: 'Profile updated successfully',
      profile: rows[0],
    });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'That email address is already in use' });
    }
    console.error('Update staff profile error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
