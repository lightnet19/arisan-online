import { Router } from 'express';
import bcrypt from 'bcrypt';
import pool from '../db';
import { authenticate, AuthRequest } from '../middleware/auth';
import { writeAuditLog } from '../services/auditLog';
import { recordFailedAttempt, isLocked, resetAttempts } from '../services/lockoutService';
import { success, error, unauthorized } from '../utils/response';
import { required, isEmail, isStrongPassword, isLength, sanitize } from '../utils/validate';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken, revokeRefreshToken, revokeAllUserTokens } from '../utils/jwt';

const router = Router();

router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    required(name, 'name');
    required(email, 'email');
    required(password, 'password');
    const validatedEmail = isEmail(email);
    const validatedPassword = isStrongPassword(password, 'Password');
    const validatedName = sanitize(isLength(name, 1, 255, 'name'));

    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      return error(res, 'Email already registered', 409, 'DUPLICATE_EMAIL');
    }

    const hashedPassword = await bcrypt.hash(validatedPassword, 10);
    const result = await pool.query(
      'INSERT INTO users (name, email, password_hash, role, kyc_status, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, NOW(), NOW()) RETURNING id, name, email, role, kyc_status',
      [validatedName, validatedEmail, hashedPassword, 'member', 'pending']
    );

    writeAuditLog({
      userId: result.rows[0].id,
      action: 'auth.register',
      entityType: 'user',
      entityId: result.rows[0].id,
      metadata: { email },
    });

    return success(res, { user: result.rows[0] }, 201);
  } catch (err) {
    if ((err as any).statusCode) {
      return res.status((err as any).statusCode).json({ success: false, error: (err as Error).message, code: (err as any).code });
    }
    return error(res, (err as Error).message, 400);
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    required(email, 'email');
    required(password, 'password');
    const validatedEmail = isEmail(email);

    // Check account lockout
    const lockMinutes = await isLocked(validatedEmail);
    if (lockMinutes > 0) {
      return error(
        res,
        `Account temporarily locked. Try again in ${lockMinutes} minute(s).`,
        423,
        'ACCOUNT_LOCKED'
      );
    }

    const result = await pool.query('SELECT id, name, email, password_hash, role FROM users WHERE email = $1', [email]);
    const user = result.rows[0];
    if (!user) {
      return error(res, 'Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    const passwordMatches = await bcrypt.compare(String(password), user.password_hash);
    if (!passwordMatches) {
      // Record failed attempt
      await recordFailedAttempt(validatedEmail);
      writeAuditLog({
        userId: user.id,
        action: 'auth.login_failed',
        entityType: 'user',
        entityId: user.id,
      });
      return error(res, 'Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    // Reset failed attempts on successful login
    await resetAttempts(validatedEmail);

    const accessToken = generateAccessToken({ id: user.id, email: user.email, role: user.role });
    const refreshToken = await generateRefreshToken(user.id);

    writeAuditLog({
      userId: user.id,
      action: 'auth.login',
      entityType: 'user',
      entityId: user.id,
    });

    return success(res, {
      accessToken,
      refreshToken,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    if ((err as any).statusCode) {
      return res.status((err as any).statusCode).json({ success: false, error: (err as Error).message, code: (err as any).code });
    }
    return error(res, (err as Error).message, 400);
  }
});

router.post('/change-password', authenticate, async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return unauthorized(res);

    const { currentPassword, newPassword } = req.body;
    required(currentPassword, 'currentPassword');
    required(newPassword, 'newPassword');

    // Verify current password
    const result = await pool.query('SELECT password_hash FROM users WHERE id = $1', [userId]);
    const user = result.rows[0];
    if (!user) return unauthorized(res);

    const valid = await bcrypt.compare(String(currentPassword), user.password_hash);
    if (!valid) {
      return error(res, 'Current password is incorrect', 403, 'INVALID_PASSWORD');
    }

    // Validate new password strength
    const validatedNewPassword = isStrongPassword(newPassword, 'New password');

    // Ensure new password is different
    if (String(currentPassword) === validatedNewPassword) {
      return error(res, 'New password must be different from current password', 400, 'SAME_PASSWORD');
    }

    const hashedPassword = await bcrypt.hash(validatedNewPassword, 10);
    await pool.query(
      'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
      [hashedPassword, userId]
    );

    writeAuditLog({
      userId,
      action: 'auth.password_change',
      entityType: 'user',
      entityId: userId,
    });

    return success(res, { message: 'Password changed successfully' });
  } catch (err) {
    if ((err as any).statusCode) {
      return res.status((err as any).statusCode).json({ success: false, error: (err as Error).message, code: (err as any).code });
    }
    return error(res, (err as Error).message, 400);
  }
});

router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;
    required(refreshToken, 'refreshToken');
    const tokenStr = String(refreshToken);

    const user = await verifyRefreshToken(tokenStr);
    if (!user) {
      return error(res, 'Invalid or expired refresh token', 401, 'INVALID_REFRESH_TOKEN');
    }

    // Revoke old token (rotation)
    await revokeRefreshToken(tokenStr);

    // Generate new tokens
    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = await generateRefreshToken(user.id);

    writeAuditLog({
      userId: user.id,
      action: 'auth.refresh_token',
      entityType: 'user',
      entityId: user.id,
    });

    return success(res, { accessToken: newAccessToken, refreshToken: newRefreshToken });
  } catch (err) {
    if ((err as any).statusCode) {
      return res.status((err as any).statusCode).json({ success: false, error: (err as Error).message, code: (err as any).code });
    }
    return error(res, (err as Error).message, 400);
  }
});

router.post('/logout', authenticate, async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return unauthorized(res);

    const { refreshToken } = req.body;
    if (refreshToken) {
      await revokeRefreshToken(String(refreshToken));
    }

    writeAuditLog({
      userId,
      action: 'auth.logout',
      entityType: 'user',
      entityId: userId,
    });

    return success(res, { message: 'Logged out successfully' });
  } catch (err) {
    if ((err as any).statusCode) {
      return res.status((err as any).statusCode).json({ success: false, error: (err as Error).message, code: (err as any).code });
    }
    return error(res, (err as Error).message, 400);
  }
});

router.post('/logout-all', authenticate, async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return unauthorized(res);

    await revokeAllUserTokens(userId);

    writeAuditLog({
      userId,
      action: 'auth.logout_all',
      entityType: 'user',
      entityId: userId,
    });

    return success(res, { message: 'Logged out from all devices' });
  } catch (err) {
    if ((err as any).statusCode) {
      return res.status((err as any).statusCode).json({ success: false, error: (err as Error).message, code: (err as any).code });
    }
    return error(res, (err as Error).message, 400);
  }
});

export default router;
