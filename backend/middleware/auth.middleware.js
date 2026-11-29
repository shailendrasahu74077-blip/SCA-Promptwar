const jwt = require('jsonwebtoken');
const env = require('../config/environment');
const db = require('../config/database');
const { error } = require('../utils/response.util');

// In-Memory Token Revocation Store
const revokedTokens = new Set();

function revokeToken(token) {
  if (token) revokedTokens.add(token);
}

function isTokenRevoked(token) {
  return revokedTokens.has(token);
}

function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return error(res, 'Authentication required. No Bearer token provided.', 401);
    }

    const token = authHeader.split(' ')[1];

    if (isTokenRevoked(token)) {
      return error(res, 'Authentication session has been revoked. Please sign in again.', 401);
    }

    const decoded = jwt.verify(token, env.JWT_SECRET);

    const user = db.users.find(u => u.id === decoded.id);
    if (!user) {
      return error(res, 'Invalid token: user no longer exists.', 401);
    }

    // Attach role-specific profile if present
    let profile = null;
    if (user.role === 'candidate') {
      profile = db.candidates.find(c => c.user_id === user.id) || null;
    } else if (user.role === 'hr') {
      profile = db.hr_profiles.find(h => h.user_id === user.id) || null;
    } else if (user.role === 'company') {
      profile = db.companies.find(c => c.user_id === user.id) || null;
    }

    req.user = {
      id: user.id,
      email: user.email,
      role: user.role,
      phone: user.phone,
      isVerified: user.is_verified,
      profile
    };

    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return error(res, 'Session token expired. Please log in again.', 401);
    }
    return error(res, 'Invalid authentication token.', 401);
  }
}

module.exports = {
  authenticate,
  revokeToken,
  isTokenRevoked,
};
