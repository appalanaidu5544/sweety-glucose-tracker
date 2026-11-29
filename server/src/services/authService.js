const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const AppError = require('../utils/AppError');

const SALT_ROUNDS = 10;
// Used to keep login timing similar when the email doesn't exist
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', SALT_ROUNDS);

function signToken(userId) {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not set in .env');
  }
  return jwt.sign({ sub: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });
}

async function registerUser({ name, email, password }) {
  const hash = await bcrypt.hash(password, SALT_ROUNDS);
  try {
    const result = await db.query(
      `INSERT INTO users (name, email, password)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, created_at`,
      [name, email, hash]
    );
    return result.rows[0];
  } catch (err) {
    if (err.code === '23505') {
      throw new AppError(409, 'An account with this email already exists.');
    }
    throw err;
  }
}

async function loginUser({ email, password }) {
  const result = await db.query(
    'SELECT id, name, email, password FROM users WHERE email = $1',
    [email]
  );
  const user = result.rows[0];

  const passwordMatches = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);
  if (!user || !passwordMatches) {
    throw new AppError(401, 'Invalid email or password.');
  }

  return {
    token: signToken(user.id),
    user: { id: user.id, name: user.name, email: user.email },
  };
}

async function getUserById(id) {
  const result = await db.query(
    'SELECT id, name, email, created_at FROM users WHERE id = $1',
    [id]
  );
  const user = result.rows[0];
  if (!user) throw new AppError(401, 'User no longer exists.');
  return user;
}

module.exports = { registerUser, loginUser, getUserById };