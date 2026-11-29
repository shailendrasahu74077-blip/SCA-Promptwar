/**
 * Security & Sanitization Middlewares
 */

function sanitizeString(str) {
  if (typeof str !== 'string') return str;
  return str
    .replace(/\0/g, '') // Strip null bytes
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '') // Remove <script> blocks
    .replace(/javascript\s*:/gi, '') // Remove javascript: pseudo-protocol
    .trim();
}

function sanitizeObject(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeObject(item));
  }
  const clean = {};
  for (const [key, val] of Object.entries(obj)) {
    // Prevent prototype pollution
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      continue;
    }
    if (typeof val === 'string') {
      clean[key] = sanitizeString(val);
    } else if (typeof val === 'object' && val !== null) {
      clean[key] = sanitizeObject(val);
    } else {
      clean[key] = val;
    }
  }
  return clean;
}

/**
 * Request payload XSS & prototype pollution sanitizer
 */
function inputSanitizer(req, res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeObject(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeObject(req.query);
  }
  if (req.params && typeof req.params === 'object') {
    req.params = sanitizeObject(req.params);
  }
  next();
}

/**
 * Path traversal guard for file endpoints & URLs
 */
function preventPathTraversal(req, res, next) {
  const rawUrl = req.originalUrl || req.url || '';
  let decodedUrl = '';
  try {
    decodedUrl = decodeURIComponent(rawUrl);
  } catch (e) {
    decodedUrl = rawUrl;
  }

  // Check raw and decoded URL for traversal tokens
  if (
    rawUrl.includes('..') ||
    rawUrl.includes('\0') ||
    decodedUrl.includes('..') ||
    decodedUrl.includes('\0') ||
    decodedUrl.toLowerCase().includes('/etc/passwd') ||
    decodedUrl.toLowerCase().includes('/etc/shadow') ||
    decodedUrl.toLowerCase().includes('win.ini')
  ) {
    return res.status(400).json({
      success: false,
      message: 'Invalid request: Potential path traversal sequence detected.',
    });
  }

  const checkValues = [
    ...Object.values(req.params || {}),
    ...Object.values(req.query || {})
  ];

  for (const val of checkValues) {
    if (typeof val === 'string') {
      let decVal = val;
      try { decVal = decodeURIComponent(val); } catch (e) {}
      if (
        val.includes('..') ||
        val.includes('\0') ||
        decVal.includes('..') ||
        decVal.includes('\0') ||
        val.includes('/../') ||
        val.includes('\\..\\')
      ) {
        return res.status(400).json({
          success: false,
          message: 'Invalid request: Potential path traversal sequence detected.',
        });
      }
    }
  }
  next();
}

module.exports = {
  inputSanitizer,
  preventPathTraversal,
  sanitizeString,
};
