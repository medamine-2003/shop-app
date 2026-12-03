require('dotenv').config();
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');
const { pool } = require('./index');

const SALT_ROUNDS = 10;

async function seed() {
  const client = await pool.connect();
  try {
    console.log('Applying schema...');
    const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    await client.query(schemaSql);

    await client.query('BEGIN');

    // 1 admin, 1 support, 4 regular users, 1 demo test user
    const users = [
      { email: 'admin@shop.local', password: 'AdminPassword123!', role: 'admin', verified: true },
      { email: 'support@shop.local', password: 'SupportPassword123!', role: 'support', verified: true },
      { email: 'alice@example.com', password: 'UserPass123!', role: 'user', verified: true },
      { email: 'bob@example.com', password: 'UserPass123!', role: 'user', verified: true },
      { email: 'charlie@example.com', password: 'UserPass123!', role: 'user', verified: false },
      { email: 'dana@example.com', password: 'UserPass123!', role: 'user', verified: true },
      { email: 'demo@shop.local', password: 'password123', role: 'user', verified: true },
    ];

    for (const u of users) {
      const hash = await bcrypt.hash(u.password, SALT_ROUNDS);
      await client.query(
        `INSERT INTO users (email, password_hash, role, verified)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (email) DO NOTHING`,
        [u.email, hash, u.role, u.verified]
      );
    }

    // 6 sample products
    const products = [
      { name: 'Wireless Mechanical Keyboard', price: 79.99, image_path: '/images/keyboard.jpg' },
      { name: 'Ergonomic USB-C Mouse', price: 34.50, image_path: '/images/mouse.jpg' },
      { name: 'Noise-Cancelling Headphones', price: 149.00, image_path: '/images/headphones.jpg' },
      { name: '27-inch 4K IPS Monitor', price: 329.99, image_path: '/images/monitor.jpg' },
      { name: 'Aluminum Laptop Stand', price: 42.00, image_path: '/images/laptop-stand.jpg' },
      { name: 'Braided USB-C Charging Cable (2m)', price: 14.99, image_path: '/images/usbc-cable.jpg' },
    ];

    const { rows: existingProducts } = await client.query('SELECT COUNT(*)::int AS count FROM products');
    if (existingProducts[0].count === 0) {
      for (const p of products) {
        await client.query(
          'INSERT INTO products (name, price, image_path) VALUES ($1, $2, $3)',
          [p.name, p.price, p.image_path]
        );
      }
    } else {
      for (const p of products) {
        await client.query(
          'UPDATE products SET image_path = $1 WHERE name = $2 AND image_path IS NULL',
          [p.image_path, p.name]
        );
      }
    }

    // 1 sample order with notes (insert only if orders table is empty)
    const { rows: existingOrders } = await client.query('SELECT COUNT(*)::int AS count FROM orders');
    if (existingOrders[0].count === 0) {
      const { rows: demoUsers } = await client.query(
        'SELECT id FROM users WHERE email = $1',
        ['demo@shop.local']
      );
      if (demoUsers.length > 0) {
        await client.query(
          `INSERT INTO orders (user_id, total, notes, status)
           VALUES ($1, $2, $3, $4)`,
          [
            demoUsers[0].id,
            114.49,
            'Please leave package at the front door. Gift wrap requested.',
            'paid',
          ]
        );
      }
    }

    await client.query('COMMIT');
    console.log('Seed completed successfully.');
    console.log('Demo logins:');
    console.log('  Customer (demo): demo@shop.local / password123');
    console.log('  Support staff:   support@shop.local / SupportPassword123!');
    console.log('  Admin staff:     admin@shop.local / AdminPassword123!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seed failed:', err);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
