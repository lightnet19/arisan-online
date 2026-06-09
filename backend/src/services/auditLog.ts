import pool from '../db';

export type AuditAction =
  | 'auth.register'
  | 'auth.login'
  | 'auth.login_failed'
  | 'auth.password_change'
  | 'auth.refresh_token'
  | 'auth.logout'
  | 'auth.logout_all'
  | 'kyc.submit'
  | 'kyc.approve'
  | 'kyc.reject'
  | 'group.create'
  | 'group.join'
  | 'invoice.create'
  | 'invoice.pay'
  | 'invoice.expire'
  | 'lottery.draw'
  | 'withdrawal.request'
  | 'withdrawal.approve'
  | 'withdrawal.reject';

export type EntityType =
  | 'user'
  | 'kyc_document'
  | 'group'
  | 'group_member'
  | 'invoice'
  | 'lottery_result'
  | 'withdrawal';

export async function writeAuditLog(params: {
  userId: number;
  action: AuditAction;
  entityType: EntityType;
  entityId: number | string;
  metadata?: Record<string, unknown>;
}) {
  // Fire-and-forget: don't await to avoid slowing main requests
  pool.query(
    `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, metadata, created_at)
     VALUES ($1, $2, $3, $4, $5, NOW())`,
    [params.userId, params.action, params.entityType, String(params.entityId), JSON.stringify(params.metadata || {})]
  ).catch((err) => console.error('Audit log write failed:', err.message));
}

export async function listAuditLogs(params: {
  page: number;
  limit: number;
  action?: string;
  entityType?: string;
  userId?: number;
  from?: string;
  to?: string;
}) {
  const { page, limit, action, entityType, userId, from, to } = params;
  const offset = (page - 1) * limit;
  const conditions: string[] = [];
  const values: any[] = [];
  let idx = 1;

  if (action) {
    conditions.push(`al.action = $${idx}`);
    values.push(action);
    idx++;
  }
  if (entityType) {
    conditions.push(`al.entity_type = $${idx}`);
    values.push(entityType);
    idx++;
  }
  if (userId) {
    conditions.push(`al.user_id = $${idx}`);
    values.push(userId);
    idx++;
  }
  if (from) {
    conditions.push(`al.created_at >= $${idx}`);
    values.push(from);
    idx++;
  }
  if (to) {
    conditions.push(`al.created_at <= $${idx}::date + interval '1 day'`);
    values.push(to);
    idx++;
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countResult = await pool.query(
    `SELECT COUNT(*)::int AS total FROM audit_logs al ${whereClause}`,
    values
  );
  const total = countResult.rows[0].total;

  const dataResult = await pool.query(
    `SELECT al.*, u.name AS user_name, u.email AS user_email
     FROM audit_logs al
     LEFT JOIN users u ON u.id = al.user_id
     ${whereClause}
     ORDER BY al.created_at DESC
     LIMIT $${idx} OFFSET $${idx + 1}`,
    [...values, limit, offset]
  );

  return { logs: dataResult.rows, total, page, limit };
}
