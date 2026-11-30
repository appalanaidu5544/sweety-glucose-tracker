const reportService = require('../services/reportService');
const AppError = require('../utils/AppError');
const { isValidDateString, todayString } = require('../utils/dateUtils');

const EMPTY_MESSAGE = 'No readings recorded for this period.';

function resolveDate(query) {
  const { date } = query;
  if (date === undefined) return todayString();
  if (!isValidDateString(date)) {
    throw AppError.validation({ date: 'Please enter a valid date (YYYY-MM-DD).' });
  }
  return date;
}

// Builds a handler for one report type. req.user.id comes from the verified JWT.
function reportHandler(buildReport) {
  return async (req, res, next) => {
    try {
      const date = resolveDate(req.query);
      const report = await buildReport(req.user.id, date);
      const body = { success: true, data: { report } };
      if (report.is_empty) body.message = EMPTY_MESSAGE;
      res.json(body);
    } catch (err) {
      next(err);
    }
  };
}

module.exports = {
  daily: reportHandler(reportService.dailyReport),
  monthToDate: reportHandler(reportService.monthToDateReport),
  monthly: reportHandler(reportService.monthlyReport),
};