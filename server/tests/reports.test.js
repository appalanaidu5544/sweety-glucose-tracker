const request = require('supertest');
const app = require('../src/app');
const { todayString } = require('../src/utils/dateUtils');
const { getPreviousMonthRange } = require('../src/utils/dateRanges');
const { setupDb, resetDb, closeDb, createUser, insertReadings } = require('./helpers');

beforeAll(setupDb);
beforeEach(resetDb);
afterAll(closeDb);

// Some readings sit just OUTSIDE each range on purpose (boundary tests)
const DATA = [
  ['2026-08-31', 'morning', 300],      // day before September
  ['2026-09-01', 'morning', 100],
  ['2026-09-15', 'morning', 150],
  ['2026-09-30', 'after_dinner', 200],
  ['2026-10-01', 'morning', 90],       // day after September
  ['2026-10-10', 'morning', 120],
  ['2026-10-15', 'morning', 110],
  ['2026-10-15', 'after_lunch', 170],
  ['2026-10-16', 'morning', 400],      // after the selected date
  ['2025-12-01', 'morning', 120],
  ['2025-12-31', 'morning', 80],
  ['2026-01-01', 'morning', 95],       // January, not December
];

let alice;
let bob;

const get = (token, path) =>
  request(app).get(path).set('Authorization', `Bearer ${token}`);

beforeEach(async () => {
  alice = await createUser('alice@example.com', 'Alice');
  bob = await createUser('bob@example.com', 'Bob');
  await insertReadings(alice.user.id, DATA);
});

describe('daily report', () => {
  test('calculates stats and lists readings in slot order', async () => {
    const res = await get(alice.token, '/api/reports/daily?date=2026-10-15');
    const report = res.body.data.report;

    expect(res.status).toBe(200);
    expect(report).toMatchObject({
      highest: 170, lowest: 110, average: 140, total_readings: 2, is_empty: false,
      start_date: '2026-10-15', end_date: '2026-10-15',
    });
    expect(report.readings.map((r) => r.time_slot)).toEqual(['morning', 'after_lunch']);
  });
});

describe('month-to-date report', () => {
  test('covers the 1st of the month through the selected date only', async () => {
    const res = await get(alice.token, '/api/reports/month-to-date?date=2026-10-15');

    expect(res.body.data.report).toMatchObject({
      start_date: '2026-10-01', end_date: '2026-10-15',
      highest: 170, lowest: 90, average: 122.5, total_readings: 4,
    });
  });
});

describe('monthly (previous month) report', () => {
  test('covers the whole previous calendar month', async () => {
    const res = await get(alice.token, '/api/reports/monthly?date=2026-10-15');

    expect(res.body.data.report).toMatchObject({
      start_date: '2026-09-01', end_date: '2026-09-30',
      highest: 200, lowest: 100, average: 150, total_readings: 3,
    });
  });

  test('handles the January to December year transition', async () => {
    const res = await get(alice.token, '/api/reports/monthly?date=2026-01-15');

    expect(res.body.data.report).toMatchObject({
      start_date: '2025-12-01', end_date: '2025-12-31',
      highest: 120, lowest: 80, average: 100, total_readings: 2,
    });
  });

  test('handles leap years and month lengths', () => {
    expect(getPreviousMonthRange('2024-03-15')).toEqual({ startDate: '2024-02-01', endDate: '2024-02-29' });
    expect(getPreviousMonthRange('2026-03-10')).toEqual({ startDate: '2026-02-01', endDate: '2026-02-28' });
    expect(getPreviousMonthRange('2026-12-31')).toEqual({ startDate: '2026-11-01', endDate: '2026-11-30' });
  });
});

describe('empty state, isolation and errors', () => {
  test('returns a friendly empty report when there are no readings', async () => {
    const res = await get(alice.token, '/api/reports/daily?date=2026-03-10');

    expect(res.status).toBe(200);
    expect(res.body.message).toBe('No readings recorded for this period.');
    expect(res.body.data.report).toMatchObject({
      highest: null, lowest: null, average: null, total_readings: 0, is_empty: true, readings: [],
    });
  });

  test("never includes another user's data", async () => {
    const res = await get(bob.token, '/api/reports/month-to-date?date=2026-10-15');

    expect(res.body.data.report.is_empty).toBe(true);
    expect(res.body.data.report.total_readings).toBe(0);
  });

  test("uses today's date when none is given", async () => {
    const res = await get(alice.token, '/api/reports/daily');

    expect(res.status).toBe(200);
    expect(res.body.data.report.selected_date).toBe(todayString());
  });

  test('rejects an invalid date', async () => {
    const res = await get(alice.token, '/api/reports/daily?date=abc');
    expect(res.status).toBe(400);
  });

  test('requires authentication', async () => {
    const res = await request(app).get('/api/reports/daily');
    expect(res.status).toBe(401);
  });
});