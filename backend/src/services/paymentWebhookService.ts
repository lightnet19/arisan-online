import pool from '../db';
import { verifyPaymentWebhook } from './paymentGateway';
import { calculateLatePenalty } from './invoiceService';

export async function processPaymentWebhook(rawBody: any, headers: Record<string, string | undefined>) {
  const verification = await verifyPaymentWebhook(rawBody, headers);

  if (!verification.invoiceReference) {
    throw new Error('Missing invoice reference');
  }

  let invoiceId: number | null = null;
  const numericReference = Number(verification.invoiceReference.replace(/^arisan-invoice-/, ''));
  if (!Number.isNaN(numericReference)) {
    invoiceId = numericReference;
  }

  const invoiceResult = await pool.query(
    `SELECT * FROM invoices WHERE id = $1 OR pg_reference = $2 LIMIT 1`,
    [invoiceId, verification.invoiceReference]
  );
  const invoice = invoiceResult.rows[0];

  if (!invoice) {
    throw new Error('Invoice record not found');
  }

  const status = verification.paymentStatus === 'PAID' ? 'paid' : verification.paymentStatus === 'PENDING' ? 'pending' : verification.paymentStatus === 'EXPIRED' ? 'expired' : 'failed';

  // Calculate late penalty if paid after due date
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

  await pool.query(
    `UPDATE invoices
     SET status = $1,
         late_penalty = $2,
         total_amount = $3,
         paid_at = CASE WHEN $1 = 'paid' THEN NOW() ELSE paid_at END,
         pg_reference = COALESCE(pg_reference, $4),
         provider_metadata = $5
     WHERE id = $6`,
    [status, latePenalty, totalAmount, verification.invoiceReference, verification.rawPayload, invoice.id]
  );

  const updatedInvoice = await pool.query('SELECT * FROM invoices WHERE id = $1', [invoice.id]);
  return updatedInvoice.rows[0];
}
