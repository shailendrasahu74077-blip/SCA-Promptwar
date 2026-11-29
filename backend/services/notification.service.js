const db = require('../config/database');

class NotificationService {
  static create({ userId, title, message, type = 'info', link = null }) {
    try {
      const notif = {
        id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        user_id: userId,
        title,
        message,
        type,
        is_read: false,
        link,
        created_at: new Date().toISOString()
      };

      db.notifications.unshift(notif);
      db.save();
      return notif;
    } catch (err) {
      console.error('[NotificationService] Failed to create notification:', err.message);
    }
  }

  static getForUser(userId) {
    return db.notifications.filter(n => n.user_id === userId);
  }

  static markAsRead(notifId, userId) {
    const notif = db.notifications.find(n => n.id === notifId && n.user_id === userId);
    if (notif) {
      notif.is_read = true;
      db.save();
      return notif;
    }
    return null;
  }
}

module.exports = NotificationService;
