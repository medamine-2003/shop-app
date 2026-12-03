# Shop App

A small e-commerce web application built with Node.js, Express, PostgreSQL (Neon-hosted), and plain HTML/CSS/JS.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create a `.env` file from `.env.example` and fill in your Neon PostgreSQL connection string and two separate JWT secrets:
   ```env
   DATABASE_URL=postgres://user:pass@<neon-host>/shopdb?sslmode=require
   USER_JWT_SECRET=<random-secret-for-customers>
   STAFF_JWT_SECRET=<different-random-secret-for-staff>
   PORT=3000
   ```

3. Apply the schema and seed sample data:
   ```bash
   npm run seed
   ```

4. Start the server:
   ```bash
   npm start
   ```

   Open `http://localhost:3000` in your browser.

## Seeded Accounts

| Role | Email | Password |
| --- | --- | --- |
| Demo customer | `demo@shop.local` | `password123` |
| Support staff | `support@shop.local` | `SupportPassword123!` |
| Admin staff | `admin@shop.local` | `AdminPassword123!` |
| Regular users | `alice@example.com`, `bob@example.com`, `charlie@example.com`, `dana@example.com` | `UserPass123!` |

## Pages

- Storefront: `/index.html`
- Product detail: `/product.html?id=<id>`
- Cart & checkout: `/cart.html`
- Customer orders & lookup by ID: `/orders.html`
- Customer login / register / password reset: `/login.html`, `/register.html`, `/reset-password.html`
- Staff login (direct URL only — not linked from main navigation): `/staff-login.html`
- Support dashboard: `/support.html`
- Admin dashboard: `/admin.html`

## ImageMagick Thumbnail Generation

`POST /admin/products/upload-image` calls ImageMagick's `convert` CLI to generate a `300x300` thumbnail. On Windows with ImageMagick 7, you can set `IMAGEMAGICK_BIN=magick` in `.env` if the legacy `convert` command is not on your `PATH`.
