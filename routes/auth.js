const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../db');

const router = express.Router();
const SALT_ROUNDS = 10;

function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

// POST /register - Create a customer account
router.post('/register', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'A valid email address is required' });
    }
    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    const { rows } = await db.query(
      `INSERT INTO users (email, password_hash, role, verified)
       VALUES ($1, $2, 'user', FALSE)
       RETURNING id, email, role, verified`,
      [normalizedEmail, passwordHash]
    );

    return res.status(201).json({
      message: 'Account created successfully',
      user: rows[0],
    });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'An account with that email already exists' });
    }
    console.error('Register error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /login - Customer login, returns a signed token (USER_JWT_SECRET)
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const { rows } = await db.query(
      'SELECT id, email, password_hash, role, verified FROM users WHERE email = $1',
      [email.trim().toLowerCase()]
    );

    const user = rows[0];
    if (!user || user.role !== 'user') {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.USER_JWT_SECRET,
      { expiresIn: '24h' }
    );

    return res.json({
      token,
      user: { id: user.id, email: user.email, role: user.role, verified: user.verified },
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /staff-login - Staff login, returns a signed token (STAFF_JWT_SECRET)
router.post('/staff-login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const { rows } = await db.query(
      'SELECT id, email, password_hash, role, verified FROM users WHERE email = $1',
      [email.trim().toLowerCase()]
    );

    const staff = rows[0];
    if (!staff || (staff.role !== 'support' && staff.role !== 'admin')) {
      return res.status(401).json({ error: 'Invalid staff credentials' });
    }

    const match = await bcrypt.compare(password, staff.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid staff credentials' });
    }

    const token = jwt.sign(
      { id: staff.id, email: staff.email, role: staff.role },
      process.env.STAFF_JWT_SECRET,
      { expiresIn: '8h' }
    );

    return res.json({
      token,
      user: { id: staff.id, email: staff.email, role: staff.role, verified: staff.verified },
    });
  } catch (err) {
    console.error('Staff login error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /request-reset - Request a password reset token (returned in response for demo purposes)
router.post('/request-reset', async (req, res) => {
  try {
    const { email } = req.body || {};
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'A valid email address is required' });
    }

    const { rows } = await db.query(
      'SELECT id, email FROM users WHERE email = $1',
      [email.trim().toLowerCase()]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'No account found with that email' });
    }

    const token = crypto.randomBytes(24).toString('hex');
    await db.query(
      'INSERT INTO reset_tokens (user_id, token, used) VALUES ($1, $2, FALSE)',
      [rows[0].id, token]
    );

    return res.json({
      message: 'Password reset token generated',
      token,
    });
  } catch (err) {
    console.error('Request reset error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /reset-password - Accepts a token and new password, updates the account
router.post('/reset-password', async (req, res) => {
  const client = await db.pool.connect();
  try {
    const { token, newPassword } = req.body || {};
    if (typeof token !== 'string' || !token.trim()) {
      return res.status(400).json({ error: 'Reset token is required' });
    }
    if (typeof newPassword !== 'string' || newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters' });
    }

    await client.query('BEGIN');

    // Atomically claim the unused token
    const { rows: tokenRows } = await client.query(
      `UPDATE reset_tokens
       SET used = TRUE
       WHERE token = $1 AND used = FALSE
       RETURNING id, user_id`,
      [token.trim()]
    );

    if (tokenRows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Invalid or already used reset token' });
    }

    const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
    await client.query(
      'UPDATE users SET password_hash = $1 WHERE id = $2',
      [passwordHash, tokenRows[0].user_id]
    );

    await client.query('COMMIT');
    return res.json({ message: 'Password updated successfully' });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Reset password error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  } finally {
    client.release();
  }
});

module.exports = router;
