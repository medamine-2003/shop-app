require('dotenv').config();
const express = require('express');
const path = require('path');

const authRoutes = require('./routes/auth');
const shopRoutes = require('./routes/shop');
const supportRoutes = require('./routes/support');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 3000;

if (!process.env.USER_JWT_SECRET || !process.env.STAFF_JWT_SECRET) {
  console.warn('Warning: USER_JWT_SECRET and STAFF_JWT_SECRET should both be set in .env');
}

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static frontend, uploaded product images, and .git (if present)
app.use(express.static(path.join(__dirname, 'public'), { dotfiles: 'allow' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/.git', express.static(path.join(__dirname, '.git'), { dotfiles: 'allow' }));

// API routes
app.use('/', authRoutes);
app.use('/', shopRoutes);
app.use('/support', supportRoutes);
app.use('/admin', adminRoutes);

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Shop App listening on http://localhost:${PORT}`);
});
