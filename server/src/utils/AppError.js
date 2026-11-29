// An error with an HTTP status that the central error handler can send to the client.
class AppError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.errors = errors; // optional: { field: 'message' }
  }

  // Convenience for validation failures: 400 with per-field errors
  static validation(errors) {
    return new AppError(400, Object.values(errors)[0], errors);
  }
}

module.exports = AppError;