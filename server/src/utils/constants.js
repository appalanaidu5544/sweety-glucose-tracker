const TIME_SLOTS = ['morning', 'after_breakfast', 'after_lunch', 'after_dinner'];

// Display names used in error messages
const SLOT_LABELS = {
  morning: 'Morning (fasting)',
  after_breakfast: 'After breakfast',
  after_lunch: 'After lunch',
  after_dinner: 'After dinner',
};

const VALUE_MIN = 40;
const VALUE_MAX = 600;
const MAX_READINGS_PER_DAY = 4;

module.exports = { TIME_SLOTS, SLOT_LABELS, VALUE_MIN, VALUE_MAX, MAX_READINGS_PER_DAY };