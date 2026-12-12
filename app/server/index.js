const os = require('os');
const path = require('path');
const express = require('express');
const pool = require('./db');

const PORT = Number(process.env.PORT || 3000);
const VERSION = process.env.APP_VERSION || '1.0';
const MAX_LENGTH = { course: 20, title: 120, body: 2000, author: 60 };

const app = express();
app.use(express.json());

// Is the process alive? Deliberately does not touch the database.
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// Can the app reach the database?
app.get('/ready', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ready' });
  } catch (err) {
    res.status(503).json({ status: 'database unavailable' });
  }
});

// Which copy of the app answered? Closing the connection lets the next call
// reach a different Pod.
app.get('/api/info', (req, res) => {
  res.set('Connection', 'close');
  res.json({ server: os.hostname(), version: VERSION });
});

app.get('/api/notices', async (req, res) => {
  const result = await pool.query('SELECT * FROM notices ORDER BY created_at DESC, id DESC');
  res.json(result.rows);
});

app.post('/api/notices', async (req, res) => {
  const notice = {};
  for (const [field, max] of Object.entries(MAX_LENGTH)) {
    const value = req.body?.[field];
    const text = typeof value === 'string' ? value.trim() : '';
    if (!text || text.length > max) {
      return res.status(400).json({ error: `${field} is required (at most ${max} characters)` });
    }
    notice[field] = text;
  }

  // $1..$4 keep user input separate from the SQL, which prevents SQL injection.
  const result = await pool.query(
    'INSERT INTO notices (course, title, body, author) VALUES ($1, $2, $3, $4) RETURNING *',
    [notice.course, notice.title, notice.body, notice.author],
  );
  res.status(201).json(result.rows[0]);
});

// The compiled React files.
app.use(express.static(path.join(__dirname, '..', 'client', 'dist')));

app.use((err, req, res, next) => {
  const status = err.status || 500;
  if (status >= 500) console.error(err.message);
  res.status(status).json({ error: status >= 500 ? 'Server error' : 'Invalid request' });
});

const server = app.listen(PORT, (err) => {
  if (err) throw err;
  console.log(`Notice board ${VERSION} listening on port ${PORT}`);
});

// Docker and Kubernetes send SIGTERM to stop the app: finish current requests first.
function shutdown() {
  server.close(() => pool.end().then(() => process.exit(0)));
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
