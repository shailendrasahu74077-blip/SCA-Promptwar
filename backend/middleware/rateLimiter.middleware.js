const rateLimit = require('express-rate-limit');

/**
 * Standard API rate limiter for general endpoints
 */
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300, // Limit each IP to 300 requests per windowMs
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  message: {
    success: false,
    message: 'Too many requests from this client. Please slow down and try again later.',
    retryAfterMinutes: 15,
  },
  skip: (req) => process.env.NODE_ENV === 'test', // Skip during automated test suites
});

/**
 * Strict rate limiter for Authentication endpoints to prevent brute-force attacks
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // Limit each IP to 30 attempts per 15 minutes
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts detected. Your access is temporarily throttled for security.',
    retryAfterMinutes: 15,
  },
  skip: (req) => process.env.NODE_ENV === 'test',
});

/**
 * Upload rate limiter to prevent disk exhaustion and spamming
 */
const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25, // Max 25 document uploads per 15 min
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Upload threshold exceeded. Please wait a few minutes before submitting additional documents.',
  },
  skip: (req) => process.env.NODE_ENV === 'test',
});

module.exports = {
  apiLimiter,
  authLimiter,
  uploadLimiter,
};
