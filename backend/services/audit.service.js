const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');

class AuditService {
  static log({ userId = null, userEmail = null, action, entityType = null, entityId = null, details = {}, req = null }) {
    try {
      let ip = '127.0.0.1';
      let userAgent = 'Unknown Client';

      if (req) {
        ip = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '127.0.0.1';
        userAgent = req.headers['user-agent'] || 'Unknown Client';
        if (!userId && req.user) userId = req.user.id;
        if (!userEmail && req.user) userEmail = req.user.email;
      }

      const logEntry = {
        id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        user_id: userId,
        user_email: userEmail,
        action,
        entity_type: entityType,
        entity_id: entityId,
        ip_address: typeof ip === 'string' ? ip.split(',')[0].trim() : '127.0.0.1',
        user_agent: userAgent,
        details,
        created_at: new Date().toISOString()
      };

      db.audit_logs.unshift(logEntry);
      // Keep recent 1000 logs
      if (db.audit_logs.length > 1000) {
        db.audit_logs.pop();
      }
      db.save();

      return logEntry;
    } catch (err) {
      console.error('[AuditService] Failed to record audit log:', err.message);
    }
  }
}

module.exports = AuditService;
