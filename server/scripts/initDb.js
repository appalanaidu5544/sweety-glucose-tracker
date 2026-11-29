const fs = require('fs');
const path = require('path');
const { pool } = require('../src/config/db');

async function initDb() {
  const reset = process.argv.includes('--reset');
  const schemaPath = path.join(__dirname, '..', 'src', 'config', 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf8');

  try {
    if (reset) {
      await pool.query('DROP TABLE IF EXISTS readings; DROP TABLE IF EXISTS users;');
      console.log('Dropped existing tables.');
    }
    await pool.query(schema);
    console.log(`Database initialized (${process.env.NODE_ENV || 'development'}).`);
  } catch (err) {
    console.error('Database initialization failed:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

initDb();