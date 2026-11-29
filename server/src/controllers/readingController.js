const readingService = require('../services/readingService');
const AppError = require('../utils/AppError');
const { validateReadingInput } = require('../validators/readingValidator');
const { isValidDateString } = require('../utils/dateUtils');

// Note: req.user.id always comes from the verified JWT, never from the request.

async function list(req, res, next) {
  try {
    const { date } = req.query;
    if (date !== undefined && !isValidDateString(date)) {
      throw AppError.validation({ date: 'Please enter a valid date (YYYY-MM-DD).' });
    }

    const readings = await readingService.listReadings(req.user.id, date);
    res.json({ success: true, data: { readings, count: readings.length } });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const { errors, values } = validateReadingInput(req.body || {});
    if (Object.keys(errors).length) throw AppError.validation(errors);

    const reading = await readingService.createReading(req.user.id, values);
    res.status(201).json({
      success: true,
      message: 'Reading added successfully.',
      data: { reading },
    });
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const { errors, values } = validateReadingInput(req.body || {});
    if (Object.keys(errors).length) throw AppError.validation(errors);

    const reading = await readingService.updateReading(req.user.id, req.params.id, values);
    res.json({
      success: true,
      message: 'Reading updated successfully.',
      data: { reading },
    });
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    await readingService.deleteReading(req.user.id, req.params.id);
    res.json({ success: true, message: 'Reading deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, create, update, remove };