const express = require('express');
const cors = require('cors');
const db = require('./config/db');

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json());

// Health check: confirms the server is up
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Sweety API is running' });
});

app.get('/api/health/db', async (req, res, next) => {
  try {
    const result = await db.query('SELECT NOW() AS now');
    res.json({ success: true, message: 'Database connected', time: result.rows[0].now });
  } catch (err) {
    next(err);
  }
});


// 404 for unknown routes
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found.' });
});

// Central error handler (we'll extend this in later phases)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({
    success: false,
    message: err.status ? err.message : 'Something went wrong. Please try again.',
  });
});

module.exports = app;