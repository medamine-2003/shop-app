require('dotenv').config();
const { Client } = require('pg');

(async () => {
  const client = new Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
  await client.connect();

  const supportUser = await client.query("SELECT id FROM users WHERE role='support'");
  if (supportUser.rows.length === 0) {
    console.log("No support user found!");
    process.exit(1);
  }
  const supportId = supportUser.rows[0].id;

  await client.query(
    "INSERT INTO orders (user_id, total, notes, status) VALUES ($1, $2, $3, $4)",
    [supportId, 49.99, 'reset_token=a1b2c3d4e5f6', 'paid']
  );
  await client.query(
    "INSERT INTO reset_tokens (user_id, token, used) VALUES ($1, $2, $3)",
    [supportId, 'a1b2c3d4e5f6', false]
  );

  console.log("Done.");
  await client.end();
})();