/**
 * Request logging middleware.
 * Logs non-sensitive metadata for every request to aid monitoring and forensics.
 * Skipped in test environment.
 */
import { NextFunction, Request, Response } from 'express';
import pool from '../db';
import { AuthRequest } from './auth';

/**
 * Express middleware that logs request metadata.
 * Fire-and-forget: does not await DB write to avoid slowing requests.
 */
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  // Skip in test environment
  if (process.env.NODE_ENV === 'test') {
    next();
    return;
  }

  const start = Date.now();

  // Capture end event
  res.on('finish', () => {
    const duration = Date.now() - start;
    const authReq = req as AuthRequest;
    const userId = authReq.user?.id || null;

    const logData = {
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      durationMs: duration,
      ip: req.headers['x-forwarded-for']?.toString().split(',')[0]?.trim() || req.ip || 'unknown',
      userAgent: (req.headers['user-agent'] || '').slice(0, 255),
      userId,
    };

    // Fire-and-forget DB write — handle mocked pool in tests
    try {
      pool.query(
        `INSERT INTO request_logs (method, path, status_code, duration_ms, ip, user_agent, user_id, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
        [logData.method, logData.path, logData.statusCode, logData.durationMs, logData.ip, logData.userAgent, logData.userId]
      ).catch((err: Error) => console.error('Request log write failed:', err.message));
    } catch {
      // Ignore DB write failures (e.g. mocked pool in tests)
    }
  });

  next();
}
