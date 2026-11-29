const authService = require('../services/authService');
const AppError = require('../utils/AppError');
const { validateRegister, validateLogin } = require('../validators/authValidator');

async function register(req, res, next) {
  try {
    const { errors, values } = validateRegister(req.body || {});
    if (Object.keys(errors).length) throw AppError.validation(errors);

    const user = await authService.registerUser(values);
    res.status(201).json({
      success: true,
      message: 'Registration successful.',
      data: { user },
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { errors, values } = validateLogin(req.body || {});
    if (Object.keys(errors).length) throw AppError.validation(errors);

    const { token, user } = await authService.loginUser(values);
    res.json({
      success: true,
      message: 'Login successful.',
      data: { token, user },
    });
  } catch (err) {
    next(err);
  }
}

async function me(req, res, next) {
  try {
    // req.user.id comes from the verified JWT, never from the request body
    const user = await authService.getUserById(req.user.id);
    res.json({ success: true, data: { user } });
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login, me };