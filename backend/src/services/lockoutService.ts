/**
 * Account lockout service.
 * Tracks failed login attempts and locks accounts after threshold.
 * All data persisted in the `users` table for resilience across restarts.
 */
import pool from '../db';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MINUTES = 15;

/**
 * Record a failed login attempt for the given email.
 * Increments the counter and locks the account if threshold is reached.
 */
export async function recordFailedAttempt(email: string): Promise<void> {
  await pool.query(
    `UPDATE users
     SET failed_login_attempts = COALESCE(failed_login_attempts, 0) + 1,
         locked_until = CASE
           WHEN COALESCE(failed_login_attempts, 0) + 1 >= $1
           THEN NOW() + INTERVAL '${LOCKOUT_DURATION_MINUTES} minutes'
           ELSE locked_until
         END,
         updated_at = NOW()
     WHERE email = $2`,
    [MAX_FAILED_ATTEMPTS, email]
  );
}

/**
 * Check if an account is currently locked.
 * Returns the remaining lockout time in minutes, or 0 if not locked.
 */
export async function isLocked(email: string): Promise<number> {
  const result = await pool.query(
    `SELECT locked_until FROM users WHERE email = $1`,
    [email]
  );
  const user = result.rows[0];
  if (!user || !user.locked_until) return 0;

  const lockedUntil = new Date(user.locked_until);
  const now = new Date();
  if (lockedUntil <= now) return 0; // Lock expired

  return Math.ceil((lockedUntil.getTime() - now.getTime()) / 60000);
}

/**
 * Reset failed login attempts and unlock the account after a successful login.
 */
export async function resetAttempts(email: string): Promise<void> {
  await pool.query(
    `UPDATE users
     SET failed_login_attempts = 0,
         locked_until = NULL,
         updated_at = NOW()
     WHERE email = $1`,
    [email]
  );
}
