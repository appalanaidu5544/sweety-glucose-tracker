// All functions take a VALID 'YYYY-MM-DD' string and return { startDate, endDate }.
// UTC arithmetic keeps month lengths, leap years and year changes correct.

const toDateString = (date) => date.toISOString().slice(0, 10);

function getParts(dateString) {
  const [year, month] = dateString.split('-').map(Number);
  return { year, month }; // month is 1-12
}

// Daily: the selected date only
function getDailyRange(date) {
  return { startDate: date, endDate: date };
}

// Month-to-date: 1st of the selected date's month through the selected date
function getMonthToDateRange(date) {
  const { year, month } = getParts(date);
  return {
    startDate: toDateString(new Date(Date.UTC(year, month - 1, 1))),
    endDate: date,
  };
}

// Monthly: the whole calendar month BEFORE the selected date's month.
// Date.UTC rolls months over automatically: month index -1 becomes December of the previous year,
// and day 0 means "the last day of the previous month".
function getPreviousMonthRange(date) {
  const { year, month } = getParts(date);
  return {
    startDate: toDateString(new Date(Date.UTC(year, month - 2, 1))),
    endDate: toDateString(new Date(Date.UTC(year, month - 1, 0))),
  };
}

module.exports = { getDailyRange, getMonthToDateRange, getPreviousMonthRange };