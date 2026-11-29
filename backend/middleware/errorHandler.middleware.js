const { error } = require('../utils/response.util');

function errorHandler(err, req, res, next) {
  // Log server errors (avoid cluttering logs during intentional test validation)
  if (process.env.NODE_ENV !== 'test' && (!err.statusCode || err.statusCode >= 500)) {
    console.error(`[Error ${req.method} ${req.originalUrl}]:`, err.stack || err);
  }

  // Multer File Upload Errors
  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return error(res, 'Uploaded document exceeds maximum allowed size (10 MB).', 400);
    }
    return error(res, `File upload error: ${err.message}`, 400);
  }

  // File type validation from filter
  if (err.message && err.message.includes('Invalid file format')) {
    return error(res, err.message, 400);
  }

  // JSON parse error
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return error(res, 'Malformed JSON payload in request body.', 400);
  }

  // Application custom errors
  if (err.statusCode) {
    return error(res, err.message, err.statusCode, err.details);
  }

  // Fallback 500
  const message = process.env.NODE_ENV === 'production'
    ? 'An unexpected error occurred. Please try again later.'
    : err.message || 'An unexpected internal server error occurred.';

  return error(res, message, 500);
}

module.exports = errorHandler;
