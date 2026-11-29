const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');

// Verifies "Authorization: Bearer <token>" and sets req.user = { id }.
// Every protected route derives the user from here, never from client input.
function authenticate(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(new AppError(401, 'Authentication required.'));
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.sub };
    next();
  } catch (err) {
    next(new AppError(401, 'Invalid or expired token.'));
  }
}

module.exports = authenticate;