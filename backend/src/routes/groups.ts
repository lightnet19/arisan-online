import { Router } from 'express';
import pool from '../db';
import { authenticate, AuthRequest } from '../middleware/auth';
import { writeAuditLog } from '../services/auditLog';
import { notifyLotteryResult, notifyWithdrawalRequest } from '../services/notificationService';
import { drawLotteryResult, getEligibleMembersForPeriod, listLotteryResultsForGroup, listLotteryResultsForUser } from '../services/lotteryService';
import {
  createWithdrawalRequest,
  getGroupPaidAmountForPeriod,
  getWithdrawalByLotteryResultId,
  getWithdrawalsForGroup,
} from '../services/withdrawalService';
import { success, error, unauthorized, notFound, forbidden } from '../utils/response';
import { required, isPositiveInt, isPositiveNumber, isIn } from '../utils/validate';
import { parsePagination, buildPaginationMeta } from '../utils/pagination';

const router = Router();

function generateInviteCode() {
  return Math.random().toString(36).slice(2, 10).toUpperCase();
}

router.post('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return unauthorized(res);

    const { name, type, cycle, baseAmount, maxMembers, leaderFeeRules } = req.body;
    required(name, 'name');
    required(type, 'type');
    required(cycle, 'cycle');
    required(baseAmount, 'baseAmount');
    required(maxMembers, 'maxMembers');
    isIn(type, ['money', 'goods'], 'type');
    isIn(cycle, ['weekly', 'monthly'], 'cycle');
    isPositiveNumber(baseAmount, 'baseAmount');
    isPositiveInt(maxMembers, 'maxMembers');

    const inviteCode = generateInviteCode();
    const result = await pool.query(
      `INSERT INTO groups (name, type, cycle, base_amount, max_members, leader_id, leader_fee_rules, invite_code, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW()) RETURNING *`,
      [name, type, cycle, Number(baseAmount), Number(maxMembers), userId, JSON.stringify(leaderFeeRules || {}), inviteCode]
    );

    const group = result.rows[0];
    writeAuditLog({
      userId,
      action: 'group.create',
      entityType: 'group',
      entityId: group.id,
      metadata: { name: group.name, type },
    });

    return success(res, group, 201);
  } catch (err) {
    return error(res, (err as Error).message);
  }
});

router.get('/', authenticate, async (req: AuthRequest, res) => {
  const userId = req.user?.id;
  if (!userId) return unauthorized(res);

  const result = await pool.query(
    `SELECT g.* FROM groups g
     JOIN group_members gm ON gm.group_id = g.id
     WHERE gm.user_id = $1
     UNION
     SELECT * FROM groups WHERE leader_id = $1`,
    [userId]
  );

  return success(res, { groups: result.rows });
});

router.get('/:id', authenticate, async (req: AuthRequest, res) => {
  const groupId = req.params.id;
  const result = await pool.query('SELECT * FROM groups WHERE id = $1', [groupId]);
  const group = result.rows[0];
  if (!group) return notFound(res, 'Group not found');
  return success(res, group);
});

router.get('/:id/members', authenticate, async (req: AuthRequest, res) => {
  const groupId = req.params.id;
  const result = await pool.query(
    `SELECT u.id, u.name, u.email, gm.joined_at, gm.status
     FROM group_members gm
     JOIN users u ON u.id = gm.user_id
     WHERE gm.group_id = $1`,
    [groupId]
  );
  return success(res, { members: result.rows });
});

router.post('/join', authenticate, async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return unauthorized(res);

    const { inviteCode } = req.body;
    required(inviteCode, 'inviteCode');

    const groupRes = await pool.query('SELECT id, max_members FROM groups WHERE invite_code = $1', [inviteCode]);
    const group = groupRes.rows[0];
    if (!group) return notFound(res, 'Invalid invite code');

    const membersCountRes = await pool.query('SELECT COUNT(*) FROM group_members WHERE group_id = $1', [group.id]);
    if (parseInt(membersCountRes.rows[0].count) >= group.max_members) {
      return error(res, 'Group is full', 400, 'GROUP_FULL');
    }

    const existingRes = await pool.query('SELECT id FROM group_members WHERE group_id = $1 AND user_id = $2', [group.id, userId]);
    if (existingRes.rows.length > 0) {
      return error(res, 'You are already a member of this group', 400, 'ALREADY_MEMBER');
    }

    await pool.query(
      'INSERT INTO group_members (group_id, user_id, joined_at, status) VALUES ($1, $2, NOW(), $3)',
      [group.id, userId, 'active']
    );

    writeAuditLog({
      userId,
      action: 'group.join',
      entityType: 'group_member',
      entityId: group.id,
      metadata: { inviteCode },
    });

    return success(res, { message: 'Successfully joined group', groupId: group.id }, 201);
  } catch (err) {
    return error(res, (err as Error).message);
  }
});

router.post('/:id/draw', authenticate, async (req: AuthRequest, res) => {
  try {
    const groupId = Number(req.params.id);
    const userId = req.user?.id;
    if (!userId) return unauthorized(res);

    const { periodNumber, prizeDetail, clientSeed } = req.body;
    required(periodNumber, 'periodNumber');
    const validatedPeriod = isPositiveInt(periodNumber, 'periodNumber');

    const groupResult = await pool.query('SELECT leader_id FROM groups WHERE id = $1', [groupId]);
    const group = groupResult.rows[0];
    if (!group) return notFound(res, 'Group not found');
    if (group.leader_id !== userId) return forbidden(res, 'Only the group leader can perform the draw');

    const duplicateResult = await pool.query(
      'SELECT id FROM lottery_results WHERE group_id = $1 AND period_number = $2',
      [groupId, validatedPeriod]
    );
    if (duplicateResult.rows.length > 0) {
      return error(res, 'A lottery has already been drawn for this period', 400, 'DUPLICATE_DRAW');
    }

    const drawResult = await drawLotteryResult(groupId, validatedPeriod, prizeDetail || `Hadiah periode ${validatedPeriod}`, clientSeed);

    writeAuditLog({
      userId,
      action: 'lottery.draw',
      entityType: 'lottery_result',
      entityId: drawResult.id,
      metadata: { periodNumber: validatedPeriod, winnerUserId: drawResult.winner_user_id },
    });
    notifyLotteryResult(drawResult.id);

    return success(res, { result: drawResult }, 201);
  } catch (err) {
    return error(res, (err as Error).message);
  }
});

router.post('/:id/withdrawals', authenticate, async (req: AuthRequest, res) => {
  try {
    const groupId = Number(req.params.id);
    const userId = req.user?.id;
    if (!userId) return unauthorized(res);

    const { lotteryResultId, amount } = req.body;
    required(lotteryResultId, 'lotteryResultId');
    const validatedLotteryResultId = isPositiveInt(lotteryResultId, 'lotteryResultId');

    const groupResult = await pool.query('SELECT leader_id FROM groups WHERE id = $1', [groupId]);
    const group = groupResult.rows[0];
    if (!group) return notFound(res, 'Group not found');
    if (group.leader_id !== userId) return forbidden(res, 'Only the group leader can request a withdrawal');

    const lotteryResultRes = await pool.query(
      `SELECT lr.*, u.name AS winner_name, u.email AS winner_email, u.kyc_status, u.bank_account
       FROM lottery_results lr
       JOIN users u ON u.id = lr.winner_user_id
       WHERE lr.id = $1 AND lr.group_id = $2`,
      [validatedLotteryResultId, groupId]
    );
    const lotteryResult = lotteryResultRes.rows[0];
    if (!lotteryResult) return notFound(res, 'Lottery result not found for this group');
    if (lotteryResult.kyc_status !== 'approved') {
      return error(res, 'Winner must have approved KYC before withdrawal request', 400, 'KYC_NOT_APPROVED');
    }
    if (!lotteryResult.bank_account) {
      return error(res, 'Winner does not have a bank account on file', 400, 'NO_BANK_ACCOUNT');
    }

    const existingWithdrawal = await getWithdrawalByLotteryResultId(validatedLotteryResultId);
    if (existingWithdrawal) {
      return error(res, 'A withdrawal request already exists for this lottery result', 400, 'DUPLICATE_WITHDRAWAL');
    }

    let withdrawalAmount = typeof amount === 'number' ? amount : undefined;
    if (withdrawalAmount === undefined) {
      withdrawalAmount = await getGroupPaidAmountForPeriod(groupId, lotteryResult.period_number);
    }
    if (Number.isNaN(withdrawalAmount) || withdrawalAmount <= 0) {
      return error(res, 'Withdrawal amount must be greater than zero', 400, 'INVALID_AMOUNT');
    }

    const withdrawalResult = await createWithdrawalRequest(
      groupId, validatedLotteryResultId, lotteryResult.winner_user_id, Number(withdrawalAmount)
    );

    writeAuditLog({
      userId,
      action: 'withdrawal.request',
      entityType: 'withdrawal',
      entityId: withdrawalResult.withdrawal.id,
      metadata: { lotteryResultId: validatedLotteryResultId, amount: withdrawalAmount, netAmount: withdrawalResult.netAmount },
    });
    notifyWithdrawalRequest(withdrawalResult.withdrawal.id);

    return success(res, {
      withdrawal: withdrawalResult.withdrawal,
      grossAmount: withdrawalResult.grossAmount,
      leaderFee: withdrawalResult.leaderFee,
      leaderFeeDetail: withdrawalResult.leaderFeeDetail,
      netAmount: withdrawalResult.netAmount,
      winner: {
        id: lotteryResult.winner_user_id,
        name: lotteryResult.winner_name,
        email: lotteryResult.winner_email,
        bank_account: lotteryResult.bank_account,
      },
    }, 201);
  } catch (err) {
    return error(res, (err as Error).message);
  }
});

router.get('/:id/withdrawals', authenticate, async (req: AuthRequest, res) => {
  const groupId = Number(req.params.id);
  const userId = req.user?.id;
  if (!userId) return unauthorized(res);

  const groupResult = await pool.query('SELECT leader_id FROM groups WHERE id = $1', [groupId]);
  const group = groupResult.rows[0];
  if (!group) return notFound(res, 'Group not found');

  const membershipResult = await pool.query(
    'SELECT id FROM group_members WHERE group_id = $1 AND user_id = $2',
    [groupId, userId]
  );
  if (membershipResult.rows.length === 0 && group.leader_id !== userId) {
    return forbidden(res, 'User is not a group member or leader');
  }

  const withdrawals = await getWithdrawalsForGroup(groupId);
  return success(res, { withdrawals });
});

router.get('/:id/lottery-results', authenticate, async (req: AuthRequest, res) => {
  const groupId = Number(req.params.id);
  const userId = req.user?.id;
  if (!userId) return unauthorized(res);

  const groupResult = await pool.query('SELECT leader_id FROM groups WHERE id = $1', [groupId]);
  const group = groupResult.rows[0];
  if (!group) return notFound(res, 'Group not found');

  const membershipResult = await pool.query(
    'SELECT id FROM group_members WHERE group_id = $1 AND user_id = $2',
    [groupId, userId]
  );
  if (membershipResult.rows.length === 0 && group.leader_id !== userId) {
    return forbidden(res, 'User is not a group member or leader');
  }

  const results = await listLotteryResultsForGroup(groupId);
  return success(res, { results });
});

router.get('/:id/eligible-members/:periodNumber', authenticate, async (req: AuthRequest, res) => {
  try {
    const groupId = Number(req.params.id);
    const periodNumber = Number(req.params.periodNumber);
    const members = await getEligibleMembersForPeriod(groupId, periodNumber);
    return success(res, { members });
  } catch (err) {
    return error(res, (err as Error).message);
  }
});

router.get('/my/lottery-results', authenticate, async (req: AuthRequest, res) => {
  const userId = req.user?.id;
  if (!userId) return unauthorized(res);
  const results = await listLotteryResultsForUser(userId);
  return success(res, { results });
});

export default router;
