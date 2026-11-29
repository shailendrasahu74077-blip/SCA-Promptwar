/**
 * Structured Production Logger
 * Supports standard log levels, request tracing, and ISO timestamps
 */

const env = require('../config/environment');

const LOG_LEVELS = {
  DEBUG: 0,
  INFO: 1,
  WARN: 2,
  ERROR: 3,
};

const CURRENT_LEVEL = env.NODE_ENV === 'production' ? LOG_LEVELS.INFO : LOG_LEVELS.DEBUG;

function formatLog(level, message, meta = {}) {
  const timestamp = new Date().toISOString();
  if (env.NODE_ENV === 'production') {
    return JSON.stringify({
      timestamp,
      level,
      message,
      ...meta,
    });
  }

  const colorMap = {
    DEBUG: '\x1b[36m', // Cyan
    INFO: '\x1b[32m',  // Green
    WARN: '\x1b[33m',  // Yellow
    ERROR: '\x1b[31m', // Red
  };
  const reset = '\x1b[0m';
  const color = colorMap[level] || reset;
  const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
  return `${color}[${timestamp}] [${level}]${reset} ${message}${metaStr}`;
}

const logger = {
  debug(msg, meta) {
    if (CURRENT_LEVEL <= LOG_LEVELS.DEBUG) {
      console.log(formatLog('DEBUG', msg, meta));
    }
  },

  info(msg, meta) {
    if (CURRENT_LEVEL <= LOG_LEVELS.INFO) {
      console.log(formatLog('INFO', msg, meta));
    }
  },

  warn(msg, meta) {
    if (CURRENT_LEVEL <= LOG_LEVELS.WARN) {
      console.warn(formatLog('WARN', msg, meta));
    }
  },

  error(msg, meta = {}) {
    if (CURRENT_LEVEL <= LOG_LEVELS.ERROR) {
      if (meta instanceof Error) {
        meta = { stack: meta.stack, message: meta.message };
      }
      console.error(formatLog('ERROR', msg, meta));
    }
  },

  // HTTP Request middleware logger
  httpMiddleware(req, res, next) {
    req.id = req.headers['x-request-id'] || `req-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    res.setHeader('X-Request-Id', req.id);
    const start = Date.now();

    res.on('finish', () => {
      const duration = Date.now() - start;
      const level = res.statusCode >= 500 ? 'ERROR' : res.statusCode >= 400 ? 'WARN' : 'INFO';
      if (CURRENT_LEVEL <= LOG_LEVELS[level]) {
        const meta = {
          requestId: req.id,
          method: req.method,
          url: req.originalUrl || req.url,
          status: res.statusCode,
          durationMs: duration,
          ip: req.ip || req.connection?.remoteAddress,
        };
        if (level === 'ERROR') {
          logger.error(`HTTP ${req.method} ${req.originalUrl} finished ${res.statusCode}`, meta);
        } else {
          logger.info(`HTTP ${req.method} ${req.originalUrl} finished ${res.statusCode}`, meta);
        }
      }
    });

    next();
  }
};

module.exports = logger;
