const { Pool } = require('pg');

// All connection settings come from environment variables, so the same code
// runs on the VM, in Docker and on Kubernetes.
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 5432),
  database: process.env.DB_NAME || 'notices',
  user: process.env.DB_USER || 'notice',
  password: process.env.DB_PASSWORD,
  connectionTimeoutMillis: 3000,
  query_timeout: 5000,
});

// Without this handler, a database restart would crash the app.
pool.on('error', (err) => console.error('Database connection lost:', err.message));

module.exports = pool;
