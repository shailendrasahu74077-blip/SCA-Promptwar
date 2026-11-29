const crypto = require('crypto');
const fs = require('fs');

/**
 * Compute SHA-256 hash from a buffer or string
 */
function sha256(data) {
  return crypto.createHash('sha256').update(data).digest('hex');
}

/**
 * Compute SHA-256 hash from a local file path
 */
function fileSha256(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', chunk => hash.update(chunk));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', err => reject(err));
  });
}

/**
 * Generate normalized text fingerprint for duplicate & similarity heuristics
 */
function textFingerprint(text) {
  if (!text) return '';
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 1000);
}

/**
 * Generate human-readable unique reference code (e.g. OFF-2026-X821, COMP-4921)
 */
function generateCode(prefix = 'REF') {
  const year = new Date().getFullYear();
  const randomChars = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${year}-${randomChars}`;
}

/**
 * Generate secure random token for QR code verification
 */
function generateSecureToken() {
  return crypto.randomBytes(24).toString('hex');
}

module.exports = {
  sha256,
  fileSha256,
  textFingerprint,
  generateCode,
  generateSecureToken,
};
