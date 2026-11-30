const request = require('supertest');
const app = require('../src/app');
const { pool } = require('../src/config/db');
const { setupDb, resetDb, closeDb, createUser } = require('./helpers');

beforeAll(setupDb);
beforeEach(resetDb);
afterAll(closeDb);

const validUser = { name: 'Alice', email: 'alice@example.com', password: 'Passw0rd!' };

describe('POST /api/auth/register', () => {
  test('registers a user and never returns the password', async () => {
    const res = await request(app).post('/api/auth/register').send(validUser);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user).toMatchObject({ name: 'Alice', email: 'alice@example.com' });
    expect(res.body.data.user.password).toBeUndefined();
  });

  test('stores a bcrypt hash, not the plain password', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const { rows } = await pool.query('SELECT password FROM users WHERE email = $1', [validUser.email]);
    expect(rows[0].password).not.toBe(validUser.password);
    expect(rows[0].password).toMatch(/^\$2[aby]\$10\$/);
    expect(rows[0].password).toHaveLength(60);
  });

  test('rejects a duplicate email, even with different capitalization', async () => {
    await request(app).post('/api/auth/register').send(validUser);
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, email: 'ALICE@Example.com' });

    expect(res.status).toBe(409);
    expect(res.body.message).toBe('An account with this email already exists.');
  });

  test('rejects missing required fields', async () => {
    const res = await request(app).post('/api/auth/register').send({});

    expect(res.status).toBe(400);
    expect(res.body.errors).toHaveProperty('name');
    expect(res.body.errors).toHaveProperty('email');
    expect(res.body.errors).toHaveProperty('password');
  });

  test('rejects an invalid email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, email: 'not-an-email' });

    expect(res.status).toBe(400);
    expect(res.body.errors.email).toBe('Please enter a valid email address.');
  });

  test('rejects a short password', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, password: '123' });

    expect(res.status).toBe(400);
    expect(res.body.errors).toHaveProperty('password');
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await request(app).post('/api/auth/register').send(validUser);
  });

  test('logs in with valid credentials and returns a JWT', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: validUser.password });

    expect(res.status).toBe(200);
    expect(typeof res.body.data.token).toBe('string');
    expect(res.body.data.user.email).toBe(validUser.email);
  });

  test('rejects a wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: 'wrong-password' });

    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid email or password.');
  });

  test('gives the same message for an unknown email', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'Passw0rd!' });

    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid email or password.');
  });

  test('rejects missing fields', async () => {
    const res = await request(app).post('/api/auth/login').send({});

    expect(res.status).toBe(400);
    expect(res.body.errors).toHaveProperty('email');
    expect(res.body.errors).toHaveProperty('password');
  });
});

describe('GET /api/auth/me', () => {
  test('requires a token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  test('rejects an invalid token', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', 'Bearer abc.def.ghi');
    expect(res.status).toBe(401);
  });

  test('returns the current user with a valid token', async () => {
    const { token } = await createUser();
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe('alice@example.com');
  });
});