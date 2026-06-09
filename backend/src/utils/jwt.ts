/**
 * JWT utility — access token and refresh token management.
 */
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import pool from '../db';

const JWT_SECRET = process.env.JWT_SECRET || 'change_this_secret';
const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET || (JWT_SECRET + '_refresh');

const ACCESS_TOKEN_EXPIRY = '30m';
const REFRESH_TOKEN_EXPIRY_DAYS = 7;

export interface TokenPayload {
  id: number;
  email: string;
  role: string;
}

/**
 * Generate a short-lived access token (JWT, 30 minutes).
 */
export function generateAccessToken(user: TokenPayload): string {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: ACCESS_TOKEN_EXPIRY }
  );
}

/**
 * Generate an opaque refresh token (40 random bytes, hex-encoded).
 * Stores SHA-256 hash in the database for revocation checks.
 * Returns the raw token (to be sent to client).
 */
export async function generateRefreshToken(userId: number): Promise<string> {
  const rawToken = crypto.randomBytes(40).toString('hex');
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_EXPIRY_DAYS);

  await pool.query(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at, created_at)
     VALUES ($1, $2, $3, NOW())`,
    [userId, tokenHash, expiresAt]
  );

  return rawToken;
}

/**
 * Verify and refresh a refresh token.
 * Returns the user payload if valid, or null if invalid/expired/revoked.
 */
export async function verifyRefreshToken(rawToken: string): Promise<TokenPayload | null> {
  const tokenHash = hashToken(rawToken);

  const result = await pool.query(
    `SELECT rt.user_id, u.email, u.role
     FROM refresh_tokens rt
     JOIN users u ON u.id = rt.user_id
     WHERE rt.token_hash = $1
       AND rt.revoked_at IS NULL
       AND rt.expires_at > NOW()`,
    [tokenHash]
  );

  const row = result.rows[0];
  if (!row) return null;

  return { id: row.user_id, email: row.email, role: row.role };
}

/**
 * Revoke a refresh token by its hash.
 */
export async function revokeRefreshToken(rawToken: string): Promise<void> {
  const tokenHash = hashToken(rawToken);
  await pool.query(
    'UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = $1 AND revoked_at IS NULL',
    [tokenHash]
  );
}

/**
 * Revoke ALL refresh tokens for a given user (logout from all devices).
 */
export async function revokeAllUserTokens(userId: number): Promise<void> {
  await pool.query(
    'UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL',
    [userId]
  );
}

/**
 * Hash a raw token using SHA-256 for secure DB storage.
 */
export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}
