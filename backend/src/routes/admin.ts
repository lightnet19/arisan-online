import { Router } from 'express';
import pool from '../db';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import {
  getWithdrawalById,
  listWithdrawals,
  processWithdrawalApproval,
  rejectWithdrawal,
  listPendingKycUsers,
  updateKycStatus,
} from '../services/withdrawalService';
import { getAdminStats, listUsers, getUserDetail } from '../services/adminService';
import { writeAuditLog, listAuditLogs } from '../services/auditLog';
import { notifyKycApproved, notifyKycRejected, notifyWithdrawalStatus } from '../services/notificationService';
import { success, error, notFound, serverError } from '../utils/response';
import { isPositiveInt } from '../utils/validate';
import { parsePagination } from '../utils/pagination';

const router = Router();

router.use(authenticate, authorize('super_admin'));

// GET /api/admin/stats
router.get('/stats', async (_req: AuthRequest, res) => {
  try {
    const stats = await getAdminStats();
    return success(res, stats);
  } catch (err) {
    return serverError(res, err);
  }
});

// GET /api/admin/users
router.get('/users', async (req: AuthRequest, res) => {
  try {
    const { page, limit } = parsePagination(req.query as any);
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const role = typeof req.query.role === 'string' ? req.query.role : undefined;
    const kycStatus = typeof req.query.kyc_status === 'string' ? req.query.kyc_status : undefined;

    const result = await listUsers({ page, limit, search, role, kycStatus });
    return success(res, { users: result.users, pagination: { total: result.total, page, limit, totalPages: Math.ceil(result.total / limit) } });
  } catch (err) {
    return serverError(res, err);
  }
});

// GET /api/admin/users/:id
router.get('/users/:id', async (req: AuthRequest, res) => {
  const userId = Number(req.params.id);
  if (Number.isNaN(userId)) return error(res, 'Invalid user ID', 400, 'INVALID_ID');

  try {
    const user = await getUserDetail(userId);
    if (!user) return notFound(res, 'User not found');
    return success(res, user);
  } catch (err) {
    return serverError(res, err);
  }
});

// GET /api/admin/audit-logs
router.get('/audit-logs', async (req: AuthRequest, res) => {
  try {
    const { page, limit } = parsePagination(req.query as any);
    const action = typeof req.query.action === 'string' ? req.query.action : undefined;
    const entityType = typeof req.query.entity_type === 'string' ? req.query.entity_type : undefined;
    const userId = typeof req.query.user_id === 'string' ? Number(req.query.user_id) : undefined;
    const from = typeof req.query.from === 'string' ? req.query.from : undefined;
    const to = typeof req.query.to === 'string' ? req.query.to : undefined;

    const result = await listAuditLogs({ page, limit, action, entityType, userId, from, to });
    return success(res, { logs: result.logs, pagination: { total: result.total, page, limit, totalPages: Math.ceil(result.total / limit) } });
  } catch (err) {
    return serverError(res, err);
  }
});

router.get('/withdrawals', async (req: AuthRequest, res) => {
  const status = typeof req.query.status === 'string' ? req.query.status.toLowerCase() : undefined;
  try {
    const withdrawals = await listWithdrawals(status);
    res.json({ withdrawals });
  } catch (error) {
    res.status(400).json({ error: (error as Error).message });
  }
});

router.patch('/withdrawals/:withdrawalId/approve', async (req: AuthRequest, res) => {
  const withdrawalId = Number(req.params.withdrawalId);
  if (Number.isNaN(withdrawalId)) {
    return res.status(400).json({ error: 'Invalid withdrawal ID' });
  }

  const existing = await getWithdrawalById(withdrawalId);
  if (!existing) {
    return res.status(404).json({ error: 'Withdrawal request not found' });
  }
  if (existing.status !== 'pending') {
    return error(res, 'Only pending withdrawals can be approved', 400, 'INVALID_STATUS');
  }

  const winnerResult = await pool.query('SELECT bank_account, name FROM users WHERE id = $1', [existing.winner_user_id]);
  const winner = winnerResult.rows[0];
  if (!winner || !winner.bank_account) {
    return error(res, 'Winner bank account information is not available', 400, 'NO_BANK_ACCOUNT');
  }

  const approved = await processWithdrawalApproval(withdrawalId, req.user!.id, winner.bank_account, winner.name);

  writeAuditLog({
    userId: req.user!.id,
    action: 'withdrawal.approve',
    entityType: 'withdrawal',
    entityId: withdrawalId,
    metadata: { amount: existing.amount, winner_user_id: existing.winner_user_id },
  });
  notifyWithdrawalStatus(withdrawalId, 'approved');

  return success(res, { withdrawal: approved.withdrawal, disbursement: approved.disbursement });
});

router.patch('/withdrawals/:withdrawalId/reject', async (req: AuthRequest, res) => {
  const withdrawalId = Number(req.params.withdrawalId);
  if (Number.isNaN(withdrawalId)) {
    return error(res, 'Invalid withdrawal ID', 400, 'INVALID_ID');
  }

  const existing = await getWithdrawalById(withdrawalId);
  if (!existing) {
    return notFound(res, 'Withdrawal request not found');
  }
  if (existing.status !== 'pending') {
    return error(res, 'Only pending withdrawals can be rejected', 400, 'INVALID_STATUS');
  }

  const rejected = await rejectWithdrawal(withdrawalId, req.user!.id);

  writeAuditLog({
    userId: req.user!.id,
    action: 'withdrawal.reject',
    entityType: 'withdrawal',
    entityId: withdrawalId,
    metadata: { amount: existing.amount, winner_user_id: existing.winner_user_id },
  });
  notifyWithdrawalStatus(withdrawalId, 'rejected');

  return success(res, { withdrawal: rejected });
});

router.get('/kyc/pending', async (_req: AuthRequest, res) => {
  try {
    const pending = await listPendingKycUsers();
    return success(res, { pending });
  } catch (err) {
    return serverError(res, err);
  }
});

router.patch('/kyc/:userId/approve', async (req: AuthRequest, res) => {
  const userId = Number(req.params.userId);
  if (Number.isNaN(userId)) return error(res, 'Invalid user ID', 400, 'INVALID_ID');

  try {
    const user = await updateKycStatus(userId, 'approved', req.user!.id);

    writeAuditLog({
      userId: req.user!.id,
      action: 'kyc.approve',
      entityType: 'kyc_document',
      entityId: userId,
      metadata: { user_email: user.email },
    });
    notifyKycApproved(userId);

    return success(res, { user });
  } catch (err) {
    return serverError(res, err);
  }
});

router.patch('/kyc/:userId/reject', async (req: AuthRequest, res) => {
  const userId = Number(req.params.userId);
  if (Number.isNaN(userId)) return error(res, 'Invalid user ID', 400, 'INVALID_ID');

  try {
    const user = await updateKycStatus(userId, 'rejected', req.user!.id);

    writeAuditLog({
      userId: req.user!.id,
      action: 'kyc.reject',
      entityType: 'kyc_document',
      entityId: userId,
      metadata: { user_email: user.email },
    });
    notifyKycRejected(userId);

    return success(res, { user });
  } catch (err) {
    return serverError(res, err);
  }
});

export default router;
