const { TIME_SLOTS, VALUE_MIN, VALUE_MAX } = require('../utils/constants');
const { isValidDateString, todayString } = require('../utils/dateUtils');

const VALUE_REQUIRED = 'Please enter a glucose value.';
const VALUE_RANGE = `Value must be between ${VALUE_MIN} and ${VALUE_MAX} mg/dl.`;

// Returns { value } on success or { error } on failure.
// Accepts whole numbers, or strings made only of digits. Rejects decimals, text, etc.
function parseValue(raw) {
  if (raw === undefined || raw === null) return { error: VALUE_REQUIRED };
  if (typeof raw === 'string' && raw.trim() === '') return { error: VALUE_REQUIRED };

  let num;
  if (typeof raw === 'number') {
    num = raw;
  } else if (typeof raw === 'string' && /^\d+$/.test(raw.trim())) {
    num = Number(raw.trim());
  } else {
    return { error: VALUE_RANGE };
  }

  if (!Number.isInteger(num) || num < VALUE_MIN || num > VALUE_MAX) {
    return { error: VALUE_RANGE };
  }
  return { value: num };
}

// Used by both create (POST) and update (PUT): all three fields are required.
function validateReadingInput(body = {}) {
  const errors = {};

  const date = typeof body.reading_date === 'string' ? body.reading_date.trim() : '';
  if (!date) errors.reading_date = 'Please select a date.';
  else if (!isValidDateString(date)) errors.reading_date = 'Please enter a valid date (YYYY-MM-DD).';
  else if (date > todayString()) errors.reading_date = 'Date cannot be in the future.';

  const slot = typeof body.time_slot === 'string' ? body.time_slot.trim() : '';
  if (!TIME_SLOTS.includes(slot)) errors.time_slot = 'Please select a valid time slot.';

  const parsed = parseValue(body.value);
  if (parsed.error) errors.value = parsed.error;

  return {
    errors,
    values: { reading_date: date, time_slot: slot, value: parsed.value },
  };
}

module.exports = { validateReadingInput };