/**
 * Sets baseline HTTP security headers on every response.
 */
export const securityHeaders = (req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
};

/**
 * Prevents client-side caching of authenticated/API responses.
 */
export const noCacheHeaders = (req, res, next) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
  next();
};

/**
 * Lightweight in-memory fixed-window rate limiter factory.
 */
export const createRateLimiter = ({ windowMs = 15 * 60 * 1000, max = 30, message = "Too many requests. Please try again later." } = {}) => {
  const hits = new Map();
  return (req, res, next) => {
    const ip = req.ip || req.socket?.remoteAddress || "unknown";
    const now = Date.now();
    const entry = hits.get(ip);

    if (!entry || now - entry.start > windowMs) {
      hits.set(ip, { start: now, count: 1 });
      return next();
    }

    entry.count += 1;
    if (entry.count > max) {
      return res.status(429).json({ message });
    }
    next();
  };
};

export const authRateLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 30 });
