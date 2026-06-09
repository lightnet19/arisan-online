import express, { Router } from 'express';
import pool from '../db';
import { authenticate, AuthRequest } from '../middleware/auth';
import { createInvoiceRecord, attachPaymentInfoToInvoice, getInvoiceById, listInvoicesByUser, listInvoicesForGroup, refreshInvoiceStatus, createInvoicesForGroup } from '../services/invoiceService';
import { writeAuditLog } from '../services/auditLog';
import { notifyInvoiceCreated, notifyInvoicePaid } from '../services/notificationService';
import { processPaymentWebhook } from '../services/paymentWebhookService';
import { success, error, unauthorized, notFound, forbidden } from '../utils/response';
import { required, isPositiveInt } from '../utils/validate';
import { parsePagination, buildPaginationMeta, applyPagination } from '../utils/pagination';

const router = Router();

router.post('/invoices', authenticate, async (req: AuthRequest, res) => {
  const userId = req.user?.id;
  const { groupId, periodNumber, dueDate } = req.body;

  if (!userId) return unauthorized(res);
  required(groupId, 'groupId');
  required(periodNumber, 'periodNumber');
  const validatedGroupId = isPositiveInt(groupId, 'groupId');
  const validatedPeriodNumber = isPositiveInt(periodNumber, 'periodNumber');

  const groupResult = await pool.query('SELECT id, base_amount, leader_id FROM groups WHERE id = $1', [groupId]);
  const group = groupResult.rows[0];
  if (!group) return notFound(res, 'Group not found');

  const membershipResult = await pool.query(
    'SELECT id FROM group_members WHERE group_id = $1 AND user_id = $2',
    [groupId, userId]
  );
  if (membershipResult.rows.length === 0 && group.leader_id !== userId) {
    return forbidden(res, 'User is not a group member or leader');
  }

  const invoice = await createInvoiceRecord(validatedGroupId, userId, validatedPeriodNumber, Number(group.base_amount), dueDate);
  const userResult = await pool.query('SELECT name, email FROM users WHERE id = $1', [userId]);
  const user = userResult.rows[0];
  const enrichedInvoice = await attachPaymentInfoToInvoice(invoice, user.name, user.email);

  writeAuditLog({
    userId,
    action: 'invoice.create',
    entityType: 'invoice',
    entityId: enrichedInvoice.id,
    metadata: { groupId, periodNumber, amount: enrichedInvoice.total_amount },
  });
  notifyInvoiceCreated(enrichedInvoice.id);

  return success(res, enrichedInvoice, 201);
});

router.get('/groups/:groupId/invoices', authenticate, async (req: AuthRequest, res) => {
  const groupId = Number(req.params.groupId);
  const userId = req.user?.id;
  const status = typeof req.query.status === 'string' ? req.query.status.toLowerCase() : undefined;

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

  try {
    const invoices = await listInvoicesForGroup(groupId, status);
    return success(res, { invoices });
  } catch (err) {
    return error(res, (err as Error).message);
  }
});

router.get('/invoices', authenticate, async (req: AuthRequest, res) => {
  const userId = req.user?.id;
  if (!userId) return unauthorized(res);

  const status = typeof req.query.status === 'string' ? req.query.status.toLowerCase() : undefined;
  try {
    const invoices = await listInvoicesByUser(userId, status);
    return success(res, { invoices });
  } catch (err) {
    return error(res, (err as Error).message);
  }
});

router.get('/invoices/:invoiceId', authenticate, async (req: AuthRequest, res) => {
  const invoiceId = Number(req.params.invoiceId);
  const userId = req.user?.id;

  if (!userId) return unauthorized(res);

  const invoice = await getInvoiceById(invoiceId);
  if (!invoice) return notFound(res, 'Invoice not found');

  const groupResult = await pool.query('SELECT leader_id FROM groups WHERE id = $1', [invoice.group_id]);
  const group = groupResult.rows[0];
  const membershipResult = await pool.query(
    'SELECT id FROM group_members WHERE group_id = $1 AND user_id = $2',
    [invoice.group_id, userId]
  );
  if (membershipResult.rows.length === 0 && invoice.user_id !== userId && group?.leader_id !== userId) {
    return forbidden(res);
  }

  return success(res, invoice);
});

router.post('/invoices/:invoiceId/refresh', authenticate, async (req: AuthRequest, res) => {
  const invoiceId = Number(req.params.invoiceId);
  const userId = req.user?.id;

  if (!userId) return unauthorized(res);

  const invoice = await getInvoiceById(invoiceId);
  if (!invoice) return notFound(res, 'Invoice not found');

  const groupResult = await pool.query('SELECT leader_id FROM groups WHERE id = $1', [invoice.group_id]);
  const group = groupResult.rows[0];
  const membershipResult = await pool.query(
    'SELECT id FROM group_members WHERE group_id = $1 AND user_id = $2',
    [invoice.group_id, userId]
  );
  if (membershipResult.rows.length === 0 && invoice.user_id !== userId && group?.leader_id !== userId) {
    return forbidden(res);
  }

  try {
    const refreshedInvoice = await refreshInvoiceStatus(invoiceId);
    return success(res, refreshedInvoice);
  } catch (err) {
    return error(res, (err as Error).message || 'Unable to refresh invoice status');
  }
});

router.post('/webhook', express.raw({ type: '*/*' }), async (req, res) => {
  try {
    const rawBody = req.body instanceof Buffer ? req.body.toString('utf8') : req.body;
    const headers = req.headers as Record<string, string | undefined>;
    const invoice = await processPaymentWebhook(rawBody, headers);
    
    if (invoice.status === 'paid') {
      writeAuditLog({
        userId: invoice.user_id,
        action: 'invoice.pay',
        entityType: 'invoice',
        entityId: invoice.id,
        metadata: { amount: invoice.total_amount, provider: invoice.payment_provider },
      });
      notifyInvoicePaid(invoice.id);
    }

    res.json({ success: true, data: { invoiceId: invoice.id, status: invoice.status } });
  } catch (error) {
    console.error('Payment webhook failed', error);
    res.status(400).json({ error: (error as Error).message || 'Webhook validation failed' });
  }
});

// POST /api/payments/groups/:groupId/batch-invoices — create invoices for ALL members (leader only)
router.post('/groups/:groupId/batch-invoices', authenticate, async (req: AuthRequest, res) => {
  const groupId = Number(req.params.groupId);
  const userId = req.user?.id;
  const { periodNumber, dueDate } = req.body;

  if (!userId) return unauthorized(res);
  required(periodNumber, 'periodNumber');
  const validatedPeriod = isPositiveInt(periodNumber, 'periodNumber');

  const groupResult = await pool.query('SELECT leader_id FROM groups WHERE id = $1', [groupId]);
  const group = groupResult.rows[0];
  if (!group) return notFound(res, 'Group not found');
  if (group.leader_id !== userId) return forbidden(res, 'Only the group leader can create batch invoices');

  try {
    const invoices = await createInvoicesForGroup(groupId, validatedPeriod, dueDate);
    return success(res, { invoices, count: invoices.length }, 201);
  } catch (err) {
    return error(res, (err as Error).message);
  }
});

export default router;
