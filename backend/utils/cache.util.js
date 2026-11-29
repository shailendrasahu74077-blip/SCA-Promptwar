/**
 * High-Performance In-Memory TTL Cache
 * Provides low-latency caching with configurable TTL and auto-purging
 */

class ResponseCache {
  constructor() {
    this.cache = new Map();
    this.cleanupInterval = setInterval(() => this.purgeExpired(), 60000);
    // Unref interval so it doesn't block node process exit
    if (this.cleanupInterval.unref) {
      this.cleanupInterval.unref();
    }
  }

  set(key, data, ttlSeconds = 60) {
    const expiresAt = Date.now() + (ttlSeconds * 1000);
    this.cache.set(key, { data, expiresAt });
  }

  get(key) {
    const entry = this.cache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }
    return entry.data;
  }

  del(key) {
    this.cache.delete(key);
  }

  invalidatePrefix(prefix) {
    for (const key of this.cache.keys()) {
      if (key.startsWith(prefix)) {
        this.cache.delete(key);
      }
    }
  }

  clear() {
    this.cache.clear();
  }

  purgeExpired() {
    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      if (now > entry.expiresAt) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Express Route Middleware
   */
  middleware(ttlSeconds = 30) {
    return (req, res, next) => {
      // Only cache idempotent GET requests
      if (req.method !== 'GET') {
        return next();
      }

      // Generate cache key from URL + user ID (for role-scoped data) or public
      const userPart = req.user ? req.user.id : 'public';
      const cacheKey = `${req.method}:${req.originalUrl || req.url}:${userPart}`;

      const cached = this.get(cacheKey);
      if (cached) {
        res.setHeader('X-Cache', 'HIT');
        return res.json(cached);
      }

      // Intercept res.json
      res.setHeader('X-Cache', 'MISS');
      const originalJson = res.json.bind(res);
      res.json = (body) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          this.set(cacheKey, body, ttlSeconds);
        }
        return originalJson(body);
      };

      next();
    };
  }
}

const cacheInstance = new ResponseCache();

module.exports = {
  cache: cacheInstance,
  cacheMiddleware: (ttl) => cacheInstance.middleware(ttl),
};
