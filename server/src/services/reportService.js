const db = require('../config/db');
const readingService = require('./readingService');
const {
  getDailyRange,
  getMonthToDateRange,
  getPreviousMonthRange,
} = require('../utils/dateRanges');

// One aggregation query for any date range. user_id is ALWAYS part of the filter.
async function aggregate(userId, { startDate, endDate }) {
  const { rows } = await db.query(
    `SELECT
       MAX(value)            AS highest,
       MIN(value)            AS lowest,
       ROUND(AVG(value), 1)  AS average,
       COUNT(*)::int         AS total_readings
     FROM readings
     WHERE user_id = $1
       AND reading_date BETWEEN $2 AND $3`,
    [userId, startDate, endDate]
  );

  const row = rows[0];
  const total = row.total_readings;

  return {
    start_date: startDate,
    end_date: endDate,
    highest: total ? row.highest : null,
    lowest: total ? row.lowest : null,
    // pg returns NUMERIC as a string, so convert it
    average: total ? Number(row.average) : null,
    total_readings: total,
    is_empty: total === 0,
  };
}

async function dailyReport(userId, date) {
  const stats = await aggregate(userId, getDailyRange(date));
  const readings = await readingService.listReadings(userId, date); // ordered by slot
  return { type: 'daily', selected_date: date, ...stats, readings };
}

async function monthToDateReport(userId, date) {
  const stats = await aggregate(userId, getMonthToDateRange(date));
  return { type: 'month_to_date', selected_date: date, ...stats };
}

async function monthlyReport(userId, date) {
  const stats = await aggregate(userId, getPreviousMonthRange(date));
  return { type: 'monthly', selected_date: date, ...stats };
}

module.exports = { dailyReport, monthToDateReport, monthlyReport };