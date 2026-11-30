const request = require('supertest');
const app = require('../src/app');
const { pool } = require('../src/config/db');
const { setupDb, resetDb, closeDb, createUser } = require('./helpers');

beforeAll(setupDb);
beforeEach(resetDb);
afterAll(closeDb);

const DATE = '2024-05-10'; // a fixed past date, so tests never depend on today
const SLOTS = ['morning', 'after_breakfast', 'after_lunch', 'after_dinner'];

const post = (token, body) =>
  request(app).post('/api/readings').set('Authorization', `Bearer ${token}`).send(body);
const put = (token, id, body) =>
  request(app).put(`/api/readings/${id}`).set('Authorization', `Bearer ${token}`).send(body);
const del = (token, id) =>
  request(app).delete(`/api/readings/${id}`).set('Authorization', `Bearer ${token}`);
const list = (token, query = '') =>
  request(app).get(`/api/readings${query}`).set('Authorization', `Bearer ${token}`);

let alice;
let bob;

beforeEach(async () => {
  alice = await createUser('alice@example.com', 'Alice');
  bob = await createUser('bob@example.com', 'Bob');
});

describe('create reading', () => {
  test('creates a valid reading and returns the date as a plain string', async () => {
    const res = await post(alice.token, { reading_date: DATE, time_slot: 'morning', value: 110 });

    expect(res.status).toBe(201);
    expect(res.body.data.reading).toMatchObject({
      reading_date: DATE,
      time_slot: 'morning',
      value: 110,
    });
  });

  test('rejects a missing value', async () => {
    const res = await post(alice.token, { reading_date: DATE, time_slot: 'morning' });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Please enter a glucose value.');
  });

  test.each([[39], [601], [100.5], ['abc']])('rejects value %p', async (value) => {
    const res = await post(alice.token, { reading_date: DATE, time_slot: 'morning', value });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Value must be between 40 and 600 mg/dl.');
  });

  test('accepts the boundary values 40 and 600', async () => {
    const low = await post(alice.token, { reading_date: DATE, time_slot: 'morning', value: 40 });
    const high = await post(alice.token, { reading_date: DATE, time_slot: 'after_lunch', value: 600 });

    expect(low.status).toBe(201);
    expect(high.status).toBe(201);
  });

  test('rejects a duplicate time slot on the same date', async () => {
    await post(alice.token, { reading_date: DATE, time_slot: 'after_lunch', value: 120 });
    const res = await post(alice.token, { reading_date: DATE, time_slot: 'after_lunch', value: 130 });

    expect(res.status).toBe(409);
    expect(res.body.message).toBe('You already have an After lunch reading for this date.');
  });

  test('rejects a fifth reading in one day', async () => {
    for (const [i, slot] of SLOTS.entries()) {
      const ok = await post(alice.token, { reading_date: DATE, time_slot: slot, value: 100 + i });
      expect(ok.status).toBe(201);
    }

    const res = await post(alice.token, { reading_date: DATE, time_slot: 'morning', value: 150 });
    expect(res.status).toBe(409);
    expect(res.body.message).toBe('You can add only 4 readings per day.');
  });

  test('rejects a future date', async () => {
    const res = await post(alice.token, { reading_date: '2099-01-01', time_slot: 'morning', value: 100 });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Date cannot be in the future.');
  });

  test('rejects an impossible date and an invalid time slot', async () => {
    const badDate = await post(alice.token, { reading_date: '2024-02-30', time_slot: 'morning', value: 100 });
    const badSlot = await post(alice.token, { reading_date: DATE, time_slot: 'midnight', value: 100 });

    expect(badDate.status).toBe(400);
    expect(badSlot.status).toBe(400);
  });

  test('stays correct when requests arrive at the same time', async () => {
    // 8 simultaneous requests: each slot twice. Exactly 4 may succeed.
    const attempts = [...SLOTS, ...SLOTS].map((time_slot, i) =>
      post(alice.token, { reading_date: DATE, time_slot, value: 100 + i })
    );
    const results = await Promise.all(attempts);
    const statuses = results.map((r) => r.status);

    expect(statuses.filter((s) => s === 201)).toHaveLength(4);
    expect(statuses.filter((s) => s === 409)).toHaveLength(4);

    const { rows } = await pool.query('SELECT COUNT(*)::int AS n FROM readings');
    expect(rows[0].n).toBe(4);
  });
});

describe('list, update and delete', () => {
  test('lists only the authenticated user\'s readings', async () => {
    await post(alice.token, { reading_date: DATE, time_slot: 'morning', value: 110 });
    await post(bob.token, { reading_date: DATE, time_slot: 'morning', value: 190 });

    const res = await list(alice.token);

    expect(res.status).toBe(200);
    expect(res.body.data.count).toBe(1);
    expect(res.body.data.readings[0].value).toBe(110);
  });

  test('filters by date', async () => {
    await post(alice.token, { reading_date: DATE, time_slot: 'morning', value: 110 });
    await post(alice.token, { reading_date: '2024-05-11', time_slot: 'morning', value: 120 });

    const res = await list(alice.token, `?date=${DATE}`);
    expect(res.body.data.count).toBe(1);
    expect(res.body.data.readings[0].reading_date).toBe(DATE);
  });

  test('updates a reading, even when the day already has four readings', async () => {
    const ids = [];
    for (const [i, slot] of SLOTS.entries()) {
      const res = await post(alice.token, { reading_date: DATE, time_slot: slot, value: 100 + i });
      ids.push(res.body.data.reading.id);
    }

    const res = await put(alice.token, ids[0], { reading_date: DATE, time_slot: 'morning', value: 115 });

    expect(res.status).toBe(200);
    expect(res.body.data.reading.value).toBe(115);
  });

  test('rejects an update into an occupied slot', async () => {
    const first = await post(alice.token, { reading_date: DATE, time_slot: 'morning', value: 100 });
    await post(alice.token, { reading_date: DATE, time_slot: 'after_lunch', value: 140 });

    const res = await put(alice.token, first.body.data.reading.id, {
      reading_date: DATE, time_slot: 'after_lunch', value: 100,
    });

    expect(res.status).toBe(409);
    expect(res.body.message).toBe('You already have an After lunch reading for this date.');
  });

  test('can move a reading to another date, and validates the final state', async () => {
    const first = await post(alice.token, { reading_date: DATE, time_slot: 'morning', value: 100 });
    const id = first.body.data.reading.id;

    const moved = await put(alice.token, id, { reading_date: '2024-05-09', time_slot: 'morning', value: 100 });
    expect(moved.status).toBe(200);
    expect(moved.body.data.reading.reading_date).toBe('2024-05-09');

    const invalid = await put(alice.token, id, { reading_date: '2024-05-09', time_slot: 'morning', value: 700 });
    expect(invalid.status).toBe(400);
  });

  test('deletes a reading, then returns 404 for it', async () => {
    const created = await post(alice.token, { reading_date: DATE, time_slot: 'morning', value: 100 });
    const id = created.body.data.reading.id;

    const first = await del(alice.token, id);
    expect(first.status).toBe(200);

    const second = await del(alice.token, id);
    expect(second.status).toBe(404);
  });

  test('returns 404 for a malformed id', async () => {
    const res = await del(alice.token, 'abc');
    expect(res.status).toBe(404);
  });
});

describe('authorization', () => {
  test('requires a token for every reading route', async () => {
    expect((await request(app).get('/api/readings')).status).toBe(401);
    expect((await request(app).post('/api/readings').send({})).status).toBe(401);
    expect((await request(app).put('/api/readings/abc').send({})).status).toBe(401);
    expect((await request(app).delete('/api/readings/abc')).status).toBe(401);
  });

  test('another user cannot update or delete a reading, and it stays intact', async () => {
    const created = await post(alice.token, { reading_date: DATE, time_slot: 'morning', value: 100 });
    const id = created.body.data.reading.id;

    const edit = await put(bob.token, id, { reading_date: DATE, time_slot: 'morning', value: 200 });
    const remove = await del(bob.token, id);
    expect(edit.status).toBe(404);
    expect(remove.status).toBe(404);

    const mine = await list(alice.token);
    expect(mine.body.data.readings[0].value).toBe(100);
  });
});