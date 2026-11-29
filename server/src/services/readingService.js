const { pool } = require('../config/db');
const db = require('../config/db');
const AppError = require('../utils/AppError');
const { SLOT_LABELS, MAX_READINGS_PER_DAY } = require('../utils/constants');

const READING_COLUMNS = 'id, reading_date, time_slot, value, created_at, updated_at';
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const notFound = () => new AppError(404, 'Reading not found.');

function mapDbError(err) {
  if (err instanceof AppError) return err;
  // Safety net: the unique constraint fired despite our checks
  if (err.code === '23505') {
    return new AppError(409, 'You already have a reading for this time slot and date.');
  }
  return err;
}

// Runs `work(client)` inside a transaction after locking the user's row.
// The lock makes concurrent writes by the same user run one at a time,
// so the "max 4 per day" and "one per slot" checks cannot race each other.
async function withUserLock(userId, work) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const lock = await client.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [userId]);
    if (lock.rowCount === 0) throw new AppError(401, 'User no longer exists.');

    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw mapDbError(err);
  } finally {
    client.release();
  }
}

// Checks the FINAL state a reading would be in: other readings on that date
// (excluding the one being edited) must leave room and must not use the slot.
async function assertCanSave(client, { userId, date, slot, excludeId = null }) {
  const { rows } = await client.query(
    `SELECT time_slot FROM readings
     WHERE user_id = $1
       AND reading_date = $2
       AND ($3::uuid IS NULL OR id <> $3::uuid)`,
    [userId, date, excludeId]
  );

  if (rows.length >= MAX_READINGS_PER_DAY) {
    throw new AppError(409, `You can add only ${MAX_READINGS_PER_DAY} readings per day.`);
  }
  if (rows.some((r) => r.time_slot === slot)) {
    throw new AppError(409, `You already have an ${SLOT_LABELS[slot]} reading for this date.`);
  }
}

async function listReadings(userId, date) {
  const params = [userId];
  let where = 'user_id = $1';
  if (date) {
    params.push(date);
    where += ' AND reading_date = $2';
  }

  const { rows } = await db.query(
    `SELECT ${READING_COLUMNS} FROM readings
     WHERE ${where}
     ORDER BY reading_date DESC,
       CASE time_slot
         WHEN 'morning' THEN 1
         WHEN 'after_breakfast' THEN 2
         WHEN 'after_lunch' THEN 3
         ELSE 4
       END`,
    params
  );
  return rows;
}

async function createReading(userId, { reading_date, time_slot, value }) {
  return withUserLock(userId, async (client) => {
    await assertCanSave(client, { userId, date: reading_date, slot: time_slot });

    const { rows } = await client.query(
      `INSERT INTO readings (user_id, reading_date, time_slot, value)
       VALUES ($1, $2, $3, $4)
       RETURNING ${READING_COLUMNS}`,
      [userId, reading_date, time_slot, value]
    );
    return rows[0];
  });
}

async function updateReading(userId, id, { reading_date, time_slot, value }) {
  if (!UUID_REGEX.test(id)) throw notFound();

  return withUserLock(userId, async (client) => {
    // user_id in the WHERE clause is what stops access to other users' readings
    const existing = await client.query(
      'SELECT id FROM readings WHERE id = $1 AND user_id = $2',
      [id, userId]
    );
    if (existing.rowCount === 0) throw notFound();

    await assertCanSave(client, { userId, date: reading_date, slot: time_slot, excludeId: id });

    const { rows } = await client.query(
      `UPDATE readings
       SET reading_date = $3, time_slot = $4, value = $5, updated_at = NOW()
       WHERE id = $1 AND user_id = $2
       RETURNING ${READING_COLUMNS}`,
      [id, userId, reading_date, time_slot, value]
    );
    return rows[0];
  });
}

async function deleteReading(userId, id) {
  if (!UUID_REGEX.test(id)) throw notFound();

  const result = await db.query(
    'DELETE FROM readings WHERE id = $1 AND user_id = $2',
    [id, userId]
  );
  if (result.rowCount === 0) throw notFound();
}

module.exports = { listReadings, createReading, updateReading, deleteReading };