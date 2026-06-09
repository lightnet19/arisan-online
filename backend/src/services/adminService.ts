import pool from '../db';

export async function getAdminStats() {
  const [
    userCount,
    kycPending,
    kycApproved,
    groupCount,
    activeGroupCount,
    invoiceCount,
    paidInvoiceCount,
    totalCollected,
    pendingWithdrawals,
    totalWithdrawn,
    recentRegistrations,
    recentPayments,
  ] = await Promise.all([
    pool.query('SELECT COUNT(*)::int AS count FROM users'),
    pool.query("SELECT COUNT(*)::int AS count FROM users WHERE kyc_status = 'pending'"),
    pool.query("SELECT COUNT(*)::int AS count FROM users WHERE kyc_status = 'approved'"),
    pool.query('SELECT COUNT(*)::int AS count FROM groups'),
    pool.query("SELECT COUNT(*)::int AS count FROM groups WHERE status = 'active'"),
    pool.query('SELECT COUNT(*)::int AS count FROM invoices'),
    pool.query("SELECT COUNT(*)::int AS count FROM invoices WHERE status = 'paid'"),
    pool.query("SELECT COALESCE(SUM(total_amount), 0)::float AS total FROM invoices WHERE status = 'paid'"),
    pool.query("SELECT COUNT(*)::int AS count FROM withdrawals WHERE status = 'pending'"),
    pool.query("SELECT COALESCE(SUM(amount), 0)::float AS total FROM withdrawals WHERE status = 'approved'"),
    pool.query(
      `SELECT d.date, COALESCE(u.cnt, 0)::int AS count
       FROM generate_series(CURRENT_DATE - 6, CURRENT_DATE, '1 day') d(date)
       LEFT JOIN (
         SELECT DATE(created_at) AS date, COUNT(*)::int AS cnt
         FROM users
         WHERE created_at >= CURRENT_DATE - 6
         GROUP BY DATE(created_at)
       ) u ON u.date = d.date
       ORDER BY d.date`
    ),
    pool.query(
      `SELECT d.date, COALESCE(p.cnt, 0)::int AS count
       FROM generate_series(CURRENT_DATE - 6, CURRENT_DATE, '1 day') d(date)
       LEFT JOIN (
         SELECT DATE(paid_at) AS date, COUNT(*)::int AS cnt
         FROM invoices
         WHERE status = 'paid' AND paid_at >= CURRENT_DATE - 6
         GROUP BY DATE(paid_at)
       ) p ON p.date = d.date
       ORDER BY d.date`
    ),
  ]);

  return {
    totalUsers: userCount.rows[0].count,
    pendingKyc: kycPending.rows[0].count,
    approvedKyc: kycApproved.rows[0].count,
    totalGroups: groupCount.rows[0].count,
    activeGroups: activeGroupCount.rows[0].count,
    totalInvoices: invoiceCount.rows[0].count,
    paidInvoices: paidInvoiceCount.rows[0].count,
    totalCollected: totalCollected.rows[0].total,
    pendingWithdrawals: pendingWithdrawals.rows[0].count,
    totalWithdrawn: totalWithdrawn.rows[0].total,
    recentRegistrations: recentRegistrations.rows.map((r: any) => ({ date: r.date, count: r.count })),
    recentPayments: recentPayments.rows.map((r: any) => ({ date: r.date, count: r.count })),
  };
}

export async function listUsers(params: {
  page: number;
  limit: number;
  search?: string;
  role?: string;
  kycStatus?: string;
}) {
  const { page, limit, search, role, kycStatus } = params;
  const offset = (page - 1) * limit;
  const conditions: string[] = [];
  const values: any[] = [];
  let idx = 1;

  if (search) {
    conditions.push(`(u.name ILIKE $${idx} OR u.email ILIKE $${idx})`);
    values.push(`%${search}%`);
    idx++;
  }
  if (role) {
    conditions.push(`u.role = $${idx}`);
    values.push(role);
    idx++;
  }
  if (kycStatus) {
    conditions.push(`u.kyc_status = $${idx}`);
    values.push(kycStatus);
    idx++;
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countResult = await pool.query(
    `SELECT COUNT(*)::int AS total FROM users u ${whereClause}`,
    values
  );
  const total = countResult.rows[0].total;

  const dataResult = await pool.query(
    `SELECT u.id, u.name, u.email, u.role, u.kyc_status, u.bank_account, u.bank_name, u.created_at
     FROM users u
     ${whereClause}
     ORDER BY u.created_at DESC
     LIMIT $${idx} OFFSET $${idx + 1}`,
    [...values, limit, offset]
  );

  return { users: dataResult.rows, total, page, limit };
}

export async function getUserDetail(userId: number) {
  const userResult = await pool.query(
    `SELECT id, name, email, role, kyc_status, bank_account, bank_name, account_holder, created_at, updated_at
     FROM users WHERE id = $1`,
    [userId]
  );
  const user = userResult.rows[0];
  if (!user) return null;

  const kycResult = await pool.query(
    'SELECT ktp_url, selfie_url, verified_at, verified_by, created_at FROM kyc_documents WHERE user_id = $1',
    [userId]
  );

  const groupsResult = await pool.query(
    `SELECT g.id, g.name, g.type, g.status, gm.joined_at, gm.status AS member_status
     FROM groups g
     JOIN group_members gm ON gm.group_id = g.id
     WHERE gm.user_id = $1
     UNION
     SELECT g.id, g.name, g.type, g.status, g.created_at AS joined_at, 'leader' AS member_status
     FROM groups g WHERE g.leader_id = $1`,
    [userId]
  );

  const invoiceResult = await pool.query(
    `SELECT COUNT(*)::int AS total, 
            COUNT(*) FILTER (WHERE status = 'paid')::int AS paid,
            COUNT(*) FILTER (WHERE status = 'pending')::int AS pending,
            COALESCE(SUM(total_amount) FILTER (WHERE status = 'paid'), 0)::float AS total_paid
     FROM invoices WHERE user_id = $1`,
    [userId]
  );

  return {
    ...user,
    kycDocument: kycResult.rows[0] || null,
    groups: groupsResult.rows || [],
    invoiceSummary: invoiceResult.rows[0] || { total: 0, paid: 0, pending: 0, total_paid: 0 },
  };
}
