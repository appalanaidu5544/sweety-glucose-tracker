const fs = require('fs');
const path = require('path');
const request = require('supertest');
const app = require('../src/app');
const { pool } = require('../src/config/db');

function assertTestEnv() {
  if (process.env.NODE_ENV !== 'test') {
    throw new Error('Refusing to run DB helpers outside NODE_ENV=test');
  }
}

// Creates the tables in the TEST database if they don't exist yet
async function setupDb() {
  assertTestEnv();
  const schema = fs.readFileSync(path.join(__dirname, '..', 'src', 'config', 'schema.sql'), 'utf8');
  await pool.query(schema);
}

async function resetDb() {
  assertTestEnv();
  await pool.query('TRUNCATE readings, users CASCADE');
}

async function closeDb() {
  await pool.end();
}

// Registers a user through the real API, logs in, and returns { token, user }
async function createUser(email = 'alice@example.com', name = 'Alice') {
  const password = 'Passw0rd!';
  await request(app).post('/api/auth/register').send({ name, email, password });
  const res = await request(app).post('/api/auth/login').send({ email, password });
  return { token: res.body.data.token, user: res.body.data.user };
}

// Inserts readings directly with SQL: rows are [date, slot, value]
async function insertReadings(userId, rows) {
  for (const [date, slot, value] of rows) {
    await pool.query(
      'INSERT INTO readings (user_id, reading_date, time_slot, value) VALUES ($1, $2, $3, $4)',
      [userId, date, slot, value]
    );
  }
}

module.exports = { setupDb, resetDb, closeDb, createUser, insertReadings };