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

function preventHPP(req, res, next) {
  if (req.query) {
    for (const [key, val] of Object.entries(req.query)) {
      if (Array.isArray(val) && key !== 'fields' && key !== 'status') {
        req.query[key] = val[val.length - 1];
      }
    }
  }
  next();
}

/**
 * Validate file binary header (magic bytes) to prevent executable spoofing
 */
function validateMagicBytes(filePath) {
  try {
    const fs = require('fs');
    if (!fs.existsSync(filePath)) return false;
    const fd = fs.openSync(filePath, 'r');
    const buffer = Buffer.alloc(8);
    fs.readSync(fd, buffer, 0, 8, 0);
    fs.closeSync(fd);

    // PDF magic bytes: %PDF (0x25 0x50 0x44 0x46)
    const isPdf = buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46;
    // PNG magic bytes: \x89PNG (0x89 0x50 0x4E 0x47)
    const isPng = buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4E && buffer[3] === 0x47;
    // JPEG magic bytes: 0xFF 0xD8 0xFF
    const isJpg = buffer[0] === 0xFF && buffer[1] === 0xD8 && buffer[2] === 0xFF;

    return isPdf || isPng || isJpg;
  } catch (err) {
    return false;
  }
}

module.exports = {
  inputSanitizer,
  preventPathTraversal,
  preventHPP,
  validateMagicBytes,
  sanitizeString,
};
