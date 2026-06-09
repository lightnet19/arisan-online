import pool from '../db';
import { createPaymentInvoice, fetchInvoiceStatus, getActiveProviderName } from './paymentGateway';

export async function getGroupMembers(groupId: number) {
  const result = await pool.query(
    `SELECT u.id, u.email, u.name FROM users u
     JOIN group_members gm ON gm.user_id = u.id
     WHERE gm.group_id = $1 AND gm.status = 'active'`,
    [groupId]
  );
  return result.rows;
}

export function calculatePlatformFee(baseAmount: number): number {
  const flatFee = 2000;
  const percentFee = baseAmount * 0.01;
  return Number((flatFee + percentFee).toFixed(2));
}

export function calculateLatePenalty(baseAmount: number, daysLate: number): number {
  const penaltyRate = 0.01;
  return Number((baseAmount * penaltyRate * daysLate).toFixed(2));
}

export async function createInvoiceRecord(
  groupId: number,
  userId: number,
  periodNumber: number,
  baseAmount: number,
  dueDate?: string
) {
  const platformFee = calculatePlatformFee(baseAmount);
  const totalAmount = Number((baseAmount + platformFee).toFixed(2));
  const status = 'pending';
  const provider = getActiveProviderName();

  const result = await pool.query(
    `INSERT INTO invoices (group_id, user_id, period_number, base_amount, platform_fee, late_penalty, total_amount, status, payment_provider, due_date, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW()) RETURNING *`,
    [groupId, userId, periodNumber, baseAmount, platformFee, 0, totalAmount, status, provider, dueDate || null]
  );

  return result.rows[0];
}

export async function attachPaymentInfoToInvoice(invoice: any, customerName: string, customerEmail: string) {
  const dueDateValue = typeof invoice.due_date === 'string' ? invoice.due_date : invoice.due_date?.toISOString?.();
  const response = await createPaymentInvoice({
    invoiceId: invoice.id,
    amount: Number(invoice.total_amount),
    currency: 'IDR',
    customerName,
    customerEmail,
    description: `Pembayaran iuran grup ${invoice.group_id}`,
    dueDate: dueDateValue,
  });

  const updateResult = await pool.query(
    `UPDATE invoices SET payment_url = $1, pg_reference = $2, provider_metadata = $3 WHERE id = $4 RETURNING *`,
    [response.paymentUrl, response.providerReference, response.providerData || {}, invoice.id]
  );

  return updateResult.rows[0];
}

export async function getGroupBaseAmount(groupId: number) {
  const result = await pool.query('SELECT base_amount FROM groups WHERE id = $1', [groupId]);
  return result.rows[0]?.base_amount ? Number(result.rows[0].base_amount) : null;
}

export async function createInvoicesForGroup(groupId: number, periodNumber: number, dueDate?: string) {
  const baseAmount = await getGroupBaseAmount(groupId);
  if (baseAmount === null) {
    throw new Error('Group not found');
  }

  const members = await getGroupMembers(groupId);
  const invoices = [];

  for (const member of members) {
    const invoice = await createInvoiceRecord(groupId, member.id, periodNumber, baseAmount, dueDate);
    const enriched = await attachPaymentInfoToInvoice(invoice, member.name, member.email);
    invoices.push(enriched);
  }

  return invoices;
}

export async function listInvoicesForGroup(groupId: number, status?: string) {
  const allowedStatuses = ['paid', 'pending', 'expired', 'failed'];
  if (status && !allowedStatuses.includes(status)) {
    throw new Error('Invalid invoice status filter');
  }

  // Auto-expire overdue invoices
  await expireOverdueInvoices();

  if (status) {
    const result = await pool.query(
      'SELECT * FROM invoices WHERE group_id = $1 AND status = $2 ORDER BY created_at DESC',
      [groupId, status]
    );
    return result.rows;
  }

  const result = await pool.query('SELECT * FROM invoices WHERE group_id = $1 ORDER BY created_at DESC', [groupId]);
  return result.rows;
}

export async function getInvoiceById(invoiceId: number) {
  const result = await pool.query(
    `SELECT i.*, g.name AS group_name
     FROM invoices i
     LEFT JOIN groups g ON g.id = i.group_id
     WHERE i.id = $1`,
    [invoiceId]
  );
  return result.rows[0];
}

export async function refreshInvoiceStatus(invoiceId: number) {
  const invoiceResult = await pool.query('SELECT * FROM invoices WHERE id = $1', [invoiceId]);
  const invoice = invoiceResult.rows[0];
  if (!invoice) {
    throw new Error('Invoice not found');
  }

  const reference = invoice.pg_reference || `arisan-invoice-${invoice.id}`;
  const verification = await fetchInvoiceStatus(reference);
  const status = verification.paymentStatus === 'PAID'
    ? 'paid'
    : verification.paymentStatus === 'PENDING'
      ? 'pending'
      : verification.paymentStatus === 'EXPIRED'
        ? 'expired'
        : 'failed';

  // Calculate late penalty if invoice is now paid and was overdue
  let latePenalty = Number(invoice.late_penalty) || 0;
  let totalAmount = Number(invoice.total_amount);
  if (status === 'paid' && invoice.due_date) {
    const dueDate = new Date(invoice.due_date);
    const now = new Date();
    const daysLate = Math.floor((now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
    if (daysLate > 0) {
      latePenalty = calculateLatePenalty(Number(invoice.base_amount), daysLate);
      const baseWithoutOldPenalty = totalAmount - (Number(invoice.late_penalty) || 0);
      totalAmount = Number((baseWithoutOldPenalty + latePenalty).toFixed(2));
    }
  }

  // Auto-expire if past due date
  const resolvedStatus = (status === 'pending' && invoice.due_date && new Date(invoice.due_date) < new Date())
    ? 'expired'
    : status;

  await pool.query(
    `UPDATE invoices
     SET status = $1,
         late_penalty = $2,
         total_amount = $3,
         paid_at = CASE WHEN $1 = 'paid' THEN NOW() ELSE paid_at END,
         provider_metadata = $4,
         pg_reference = COALESCE(pg_reference, $5),
         updated_at = NOW()
     WHERE id = $6`,
    [resolvedStatus, latePenalty, totalAmount, verification.rawPayload || {}, verification.invoiceReference, invoiceId]
  );

  const updatedResult = await pool.query(`SELECT i.*, g.name AS group_name FROM invoices i LEFT JOIN groups g ON g.id = i.group_id WHERE i.id = $1`, [invoiceId]);
  return updatedResult.rows[0];
}

/**
 * Auto-expire pending invoices that are past their due date.
 * Call this before listing or refreshing invoices.
 */
export async function expireOverdueInvoices() {
  await pool.query(
    `UPDATE invoices SET status = 'expired', updated_at = NOW()
     WHERE status = 'pending' AND due_date IS NOT NULL AND due_date < NOW()`
  );
}

export async function listInvoicesByUser(userId: number, status?: string) {
  const allowedStatuses = ['paid', 'pending', 'expired', 'failed'];
  if (status && !allowedStatuses.includes(status)) {
    throw new Error('Invalid invoice status filter');
  }

  // Auto-expire overdue invoices
  await expireOverdueInvoices();

  if (status) {
    const result = await pool.query(
      `SELECT i.*, g.name as group_name
       FROM invoices i
       JOIN groups g ON g.id = i.group_id
       WHERE i.user_id = $1 AND i.status = $2
       ORDER BY i.created_at DESC`,
      [userId, status]
    );
    return result.rows;
  }

  const result = await pool.query(
    `SELECT i.*, g.name as group_name
     FROM invoices i
     JOIN groups g ON g.id = i.group_id
     WHERE i.user_id = $1
     ORDER BY i.created_at DESC`,
    [userId]
  );
  return result.rows;
}
