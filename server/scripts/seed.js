const bcrypt = require('bcrypt');
const { pool } = require('../src/config/db');
const { TIME_SLOTS } = require('../src/utils/constants');

const DEMO_USER = { name: 'Demo Patient', email: 'demo@sweety.app', password: 'Demo@1234' };
const BASE = { morning: 95, after_breakfast: 150, after_lunch: 140, after_dinner: 135 };

const pad = (n) => String(n).padStart(2, '0');
const fmt = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// Previous month (all days) + current month up to today.
// Values are deterministic, so every run produces the same data.
function buildReadings() {
  const today = new Date();
  const todayStr = fmt(today);
  const start = new Date(today.getFullYear(), today.getMonth() - 1, 1); // JS handles January -> December
  const rows = [];

  for (const d = new Date(start); d <= today; d.setDate(d.getDate() + 1)) {
    const dateStr = fmt(d);
    // Today gets 3 readings so you can still add the 4th in the demo
    const count = dateStr === todayStr ? 3 : 2 + (d.getDate() % 3); // 2, 3 or 4 per day
    TIME_SLOTS.slice(0, count).forEach((slot, i) => {
      const variation = ((d.getDate() * 37 + i * 11) % 41) - 15;
      rows.push([dateStr, slot, BASE[slot] + variation]);
    });
  }
  return rows;
}

async function seed() {
  if (process.env.NODE_ENV === 'production') {
    console.error('Refusing to seed in production.');
    process.exit(1);
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Deleting the user also deletes their readings (ON DELETE CASCADE)
    await client.query('DELETE FROM users WHERE email = $1', [DEMO_USER.email]);

    const hash = await bcrypt.hash(DEMO_USER.password, 10);
    const { rows } = await client.query(
      'INSERT INTO users (name, email, password) VALUES ($1, $2, $3) RETURNING id',
      [DEMO_USER.name, DEMO_USER.email, hash]
    );
    const userId = rows[0].id;

    const readings = buildReadings();
    for (const [date, slot, value] of readings) {
      await client.query(
        'INSERT INTO readings (user_id, reading_date, time_slot, value) VALUES ($1, $2, $3, $4)',
        [userId, date, slot, value]
      );
    }

    await client.query('COMMIT');
    console.log(`Seeded demo user with ${readings.length} readings.`);
    console.log(`  Email:    ${DEMO_USER.email}`);
    console.log(`  Password: ${DEMO_USER.password}`);
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

seed();