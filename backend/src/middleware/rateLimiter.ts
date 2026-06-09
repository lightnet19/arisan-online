/**
 * Rate limiters untuk endpoint API.
 * Menggunakan in-memory store (express-rate-limit default).
 * Untuk multi-instance scaling, gunakan rate-limit-redis.
 */
import rateLimit from 'express-rate-limit';

const isTest = process.env.NODE_ENV === 'test';

/**
 * Wrap rateLimit to skip entirely in test environment.
 */
function createLimiter(options: Parameters<typeof rateLimit>[0]) {
  return rateLimit({
    ...options,
    skip: isTest ? () => true : (options.skip || (() => false)),
  });
}

// keyGenerator: express-rate-limit uses IP-based limiting by default

/**
 * Global rate limiter — 200 requests per 15 minutes per IP.
 * Used for general API protection.
 */
export const globalLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too many requests. Please try again later.',
    code: 'RATE_LIMIT_EXCEEDED',
  },
  skip: (req) => req.path === '/api/health',
});

/**
 * Login rate limiter — 10 attempts per 15 minutes per IP.
 */
export const loginLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too many login attempts. Please try again later.',
    code: 'LOGIN_RATE_LIMIT',
  },
});

/**
 * Register rate limiter — 5 attempts per 15 minutes per IP.
 */
export const registerLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too many registration attempts. Please try again later.',
    code: 'REGISTER_RATE_LIMIT',
  },
});

/**
 * Heavy API rate limiter — 50 requests per 15 minutes per IP.
 */
export const heavyLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too many requests. Please slow down.',
    code: 'HEAVY_RATE_LIMIT',
  },
});
