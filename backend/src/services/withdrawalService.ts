import pool from '../db';
import { disburseFunds, getActiveProviderName } from './paymentGateway';

export interface WithdrawalRecord {
  id: number;
  group_id: number;
  lottery_result_id: number;
  winner_user_id: number;
  amount: number;
  status: string;
  approved_by: number | null;
  disbursed_at: string | null;
  payment_provider?: string | null;
  provider_reference?: string | null;
  provider_metadata?: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export async function getWithdrawalById(withdrawalId: number) {
  const result = await pool.query('SELECT * FROM withdrawals WHERE id = $1', [withdrawalId]);
  return result.rows[0];
}

export async function getWithdrawalByLotteryResultId(lotteryResultId: number) {
  const result = await pool.query('SELECT * FROM withdrawals WHERE lottery_result_id = $1', [lotteryResultId]);
  return result.rows[0];
}

export async function createWithdrawalRequest(
  groupId: number,
  lotteryResultId: number,
  winnerUserId: number,
  amount: number
) {
  // Read leader fee rules from group settings
  const groupResult = await pool.query('SELECT leader_fee_rules FROM groups WHERE id = $1', [groupId]);
  const group = groupResult.rows[0];
  let leaderFee = 0;
  let leaderFeeDetail: Record<string, unknown> = {};

  if (group?.leader_fee_rules) {
    const rules = typeof group.leader_fee_rules === 'string'
      ? JSON.parse(group.leader_fee_rules)
      : group.leader_fee_rules;

    if (rules.enabled) {
      if (rules.type === 'percentage') {
        leaderFee = Number((amount * (rules.value || 0) / 100).toFixed(2));
      } else if (rules.type === 'fixed') {
        leaderFee = Number(rules.value || 0);
      }
      leaderFeeDetail = { type: rules.type, value: rules.value, calculated: leaderFee };
    }
  }

  const netAmount = Number((amount - leaderFee).toFixed(2));

  const result = await pool.query(
    `INSERT INTO withdrawals (group_id, lottery_result_id, winner_user_id, amount, status, created_at, updated_at)
     VALUES ($1, $2, $3, $4, 'pending', NOW(), NOW()) RETURNING *`,
    [groupId, lotteryResultId, winnerUserId, netAmount]
  );

  return {
    withdrawal: result.rows[0],
    grossAmount: amount,
    leaderFee,
    leaderFeeDetail,
    netAmount,
  };
}

export async function getWithdrawalsForGroup(groupId: number) {
  const result = await pool.query(
    `SELECT w.*, u.name AS winner_name, u.email AS winner_email, a.name AS approved_by_name
     FROM withdrawals w
     JOIN users u ON u.id = w.winner_user_id
     LEFT JOIN users a ON a.id = w.approved_by
     WHERE w.group_id = $1
     ORDER BY w.created_at DESC`,
    [groupId]
  );

  return result.rows;
}

export async function listWithdrawals(status?: string) {
  const allowed = ['pending', 'approved', 'rejected'];
  if (status && !allowed.includes(status)) {
    throw new Error('Invalid withdrawal status filter');
  }

  if (status) {
    const result = await pool.query(
      `SELECT w.*, u.name AS winner_name, u.email AS winner_email, a.name AS approved_by_name, g.name AS group_name
       FROM withdrawals w
       JOIN users u ON u.id = w.winner_user_id
       LEFT JOIN users a ON a.id = w.approved_by
       LEFT JOIN groups g ON g.id = w.group_id
       WHERE w.status = $1
       ORDER BY w.created_at DESC`,
      [status]
    );
    return result.rows;
  }

  const result = await pool.query(
    `SELECT w.*, u.name AS winner_name, u.email AS winner_email, a.name AS approved_by_name, g.name AS group_name
     FROM withdrawals w
     JOIN users u ON u.id = w.winner_user_id
     LEFT JOIN users a ON a.id = w.approved_by
     LEFT JOIN groups g ON g.id = w.group_id
     ORDER BY w.created_at DESC`
  );
  return result.rows;
}

export async function processWithdrawalApproval(withdrawalId: number, approvedBy: number, bankAccount: string, accountHolderName?: string) {
  const withdrawal = await getWithdrawalById(withdrawalId);
  if (!withdrawal) {
    throw new Error('Withdrawal request not found');
  }
  if (withdrawal.status !== 'pending') {
    throw new Error('Only pending withdrawals can be approved');
  }

  const providerName = getActiveProviderName();
  const disbursement = await disburseFunds({
    withdrawalId,
    amount: Number(withdrawal.amount),
    bankAccount,
    accountHolderName,
    description: `Pencairan arisan untuk withdrawal ${withdrawalId}`,
  });

  const result = await pool.query(
    `UPDATE withdrawals SET status = 'approved', approved_by = $1, disbursed_at = NOW(), payment_provider = $2, provider_reference = $3, provider_metadata = $4, updated_at = NOW()
     WHERE id = $5 RETURNING *`,
    [approvedBy, providerName, disbursement.disbursementReference, disbursement.providerData || {}, withdrawalId]
  );

  return { withdrawal: result.rows[0], disbursement };
}

export async function rejectWithdrawal(withdrawalId: number, approvedBy: number) {
  const result = await pool.query(
    `UPDATE withdrawals SET status = 'rejected', approved_by = $1, updated_at = NOW()
     WHERE id = $2 RETURNING *`,
    [approvedBy, withdrawalId]
  );
  return result.rows[0];
}

export async function getGroupPaidAmountForPeriod(groupId: number, periodNumber: number) {
  const result = await pool.query(
    `SELECT COALESCE(SUM(total_amount), 0) AS total_paid
     FROM invoices
     WHERE group_id = $1 AND period_number = $2 AND status = 'paid'`,
    [groupId, periodNumber]
  );
  return Number(result.rows[0]?.total_paid || 0);
}

export async function listPendingKycUsers() {
  const result = await pool.query(
    `SELECT u.id, u.name, u.email, u.bank_account, kd.ktp_url, kd.selfie_url, kd.created_at
     FROM users u
     JOIN kyc_documents kd ON kd.user_id = u.id
     WHERE u.kyc_status = 'pending'
     ORDER BY kd.created_at DESC`
  );
  return result.rows;
}

export async function updateKycStatus(userId: number, status: 'approved' | 'rejected', reviewedBy: number) {
  await pool.query('UPDATE users SET kyc_status = $1, updated_at = NOW() WHERE id = $2', [status, userId]);
  await pool.query(
    `UPDATE kyc_documents SET verified_at = NOW(), verified_by = $1 WHERE user_id = $2`,
    [reviewedBy, userId]
  );
  const result = await pool.query('SELECT id, name, email, role, kyc_status, bank_account FROM users WHERE id = $1', [userId]);
  return result.rows[0];
}
