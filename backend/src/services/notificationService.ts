import nodemailer from 'nodemailer';
import pool from '../db';
import {
  kycApproved,
  kycRejected,
  invoiceCreated,
  invoicePaid,
  lotteryResult,
  withdrawalRequest,
  withdrawalStatus,
} from './emailTemplates';

const SMTP_HOST = process.env.SMTP_HOST || '';
const SMTP_PORT = Number(process.env.SMTP_PORT) || 587;
const SMTP_SECURE = process.env.SMTP_SECURE === 'true';
const SMTP_USER = process.env.SMTP_USER || '';
const SMTP_PASS = process.env.SMTP_PASS || '';
const SMTP_FROM = process.env.SMTP_FROM || 'Arisan Digital <noreply@arisandigital.com>';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

let transporter: nodemailer.Transporter | null = null;

function getTransporter(): nodemailer.Transporter | null {
  if (transporter) return transporter;

  if (!SMTP_HOST) {
    console.log('[Notification] Mock mode: SMTP not configured. Emails will be logged.');
    return null;
  }

  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_SECURE,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  });

  return transporter;
}

function replacePlaceholders(html: string): string {
  return html.replace(/\{\{FRONTEND_URL\}\}/g, FRONTEND_URL);
}

/**
 * Send an email. Fire-and-forget — does not await the send.
 * In mock mode (no SMTP_HOST), logs to console instead.
 */
export async function sendEmail(params: { to: string; subject: string; html: string }): Promise<void> {
  const html = replacePlaceholders(params.html);
  const t = getTransporter();

  if (!t) {
    console.log(`[Notification] MOCK EMAIL ---`);
    console.log(`  To: ${params.to}`);
    console.log(`  Subject: ${params.subject}`);
    console.log(`  Body: (HTML, ${html.length} chars)`);
    console.log(`[Notification] --- END MOCK EMAIL`);
    return;
  }

  try {
    await t.sendMail({
      from: SMTP_FROM,
      to: params.to,
      subject: params.subject,
      html,
    });
  } catch (error) {
    console.error(`[Notification] Failed to send email to ${params.to}:`, (error as Error).message);
  }
}

// --- Helper Functions ---

/** Get user email and name from DB, then send email. */
async function notifyUser(userId: number, subject: string, htmlTemplate: (name: string) => string): Promise<void> {
  try {
    const result = await pool.query('SELECT name, email FROM users WHERE id = $1', [userId]);
    const user = result.rows[0];
    if (!user) return;
    sendEmail({ to: user.email, subject, html: htmlTemplate(user.name) });
  } catch (error) {
    console.error(`[Notification] Error notifying user ${userId}:`, (error as Error).message);
  }
}

/** Get admin users and send email to each. */
async function notifyAdmins(subject: string, html: string): Promise<void> {
  try {
    const result = await pool.query("SELECT name, email FROM users WHERE role = 'super_admin'");
    for (const admin of result.rows) {
      sendEmail({ to: admin.email, subject, html });
    }
  } catch (error) {
    console.error(`[Notification] Error notifying admins:`, (error as Error).message);
  }
}

/** Send notification to all members of a group (except excluded user). */
async function notifyGroupMembers(groupId: number, subject: string, htmlTemplate: (name: string) => string, excludeUserId?: number): Promise<void> {
  try {
    const result = await pool.query(
      `SELECT u.id, u.name, u.email FROM users u
       JOIN group_members gm ON gm.user_id = u.id
       WHERE gm.group_id = $1 AND gm.status = 'active'
       ${excludeUserId ? 'AND u.id != $2' : ''}`,
      excludeUserId ? [groupId, excludeUserId] : [groupId]
    );
    for (const member of result.rows) {
      sendEmail({ to: member.email, subject, html: htmlTemplate(member.name) });
    }
  } catch (error) {
    console.error(`[Notification] Error notifying group members:`, (error as Error).message);
  }
}

// --- KYC Notifications ---

export function notifyKycApproved(userId: number): void {
  notifyUser(userId, '✅ KYC Disetujui — Arisan Digital', kycApproved);
}

export function notifyKycRejected(userId: number): void {
  notifyUser(userId, '✕ KYC Ditolak — Arisan Digital', kycRejected);
}

// --- Invoice Notifications ---

export async function notifyInvoiceCreated(invoiceId: number): Promise<void> {
  try {
    const result = await pool.query(
      `SELECT i.*, u.name AS user_name, u.email AS user_email, g.name AS group_name
       FROM invoices i
       JOIN users u ON u.id = i.user_id
       JOIN groups g ON g.id = i.group_id
       WHERE i.id = $1`,
      [invoiceId]
    );
    const invoice = result.rows[0];
    if (!invoice) return;

    const html = invoiceCreated(
      invoice.user_name, invoice.group_name,
      invoice.period_number, Number(invoice.total_amount),
      invoice.due_date, invoice.payment_url
    );
    sendEmail({
      to: invoice.user_email,
      subject: `📄 Invoice Periode ${invoice.period_number} — ${invoice.group_name}`,
      html,
    });
  } catch (error) {
    console.error(`[Notification] Error notifying invoice created:`, (error as Error).message);
  }
}

export async function notifyInvoicePaid(invoiceId: number): Promise<void> {
  try {
    const result = await pool.query(
      `SELECT i.*, u.name AS user_name, u.email AS user_email, g.name AS group_name
       FROM invoices i
       JOIN users u ON u.id = i.user_id
       JOIN groups g ON g.id = i.group_id
       WHERE i.id = $1`,
      [invoiceId]
    );
    const invoice = result.rows[0];
    if (!invoice) return;

    const html = invoicePaid(
      invoice.user_name, invoice.group_name,
      invoice.period_number, Number(invoice.total_amount)
    );
    sendEmail({
      to: invoice.user_email,
      subject: `✅ Pembayaran Diterima — ${invoice.group_name} Periode ${invoice.period_number}`,
      html,
    });
  } catch (error) {
    console.error(`[Notification] Error notifying invoice paid:`, (error as Error).message);
  }
}

// --- Lottery Notification ---

export async function notifyLotteryResult(lotteryResultId: number): Promise<void> {
  try {
    const result = await pool.query(
      `SELECT lr.*, g.name AS group_name, w.name AS winner_name, w.email AS winner_email
       FROM lottery_results lr
       JOIN groups g ON g.id = lr.group_id
       JOIN users w ON w.id = lr.winner_user_id
       WHERE lr.id = $1`,
      [lotteryResultId]
    );
    const draw = result.rows[0];
    if (!draw) return;

    // Notify all group members
    const membersResult = await pool.query(
      `SELECT u.id, u.name, u.email FROM users u
       JOIN group_members gm ON gm.user_id = u.id
       WHERE gm.group_id = $1 AND gm.status = 'active'`,
      [draw.group_id]
    );

    for (const member of membersResult.rows) {
      const isWinner = member.id === draw.winner_user_id;
      const html = lotteryResult(member.name, draw.group_name, draw.period_number, draw.winner_name, isWinner);
      sendEmail({
        to: member.email,
        subject: isWinner
          ? `🎉 Selamat! Anda Pemenang Undian ${draw.group_name}!`
          : `🎲 Hasil Undian ${draw.group_name} Periode ${draw.period_number}`,
        html,
      });
    }
  } catch (error) {
    console.error(`[Notification] Error notifying lottery result:`, (error as Error).message);
  }
}

// --- Withdrawal Notifications ---

export async function notifyWithdrawalRequest(withdrawalId: number): Promise<void> {
  try {
    const result = await pool.query(
      `SELECT w.*, g.name AS group_name, u.name AS winner_name
       FROM withdrawals w
       JOIN groups g ON g.id = w.group_id
       JOIN users u ON u.id = w.winner_user_id
       WHERE w.id = $1`,
      [withdrawalId]
    );
    const wd = result.rows[0];
    if (!wd) return;

    const html = withdrawalRequest('Admin', wd.group_name, Number(wd.amount), wd.winner_name);
    notifyAdmins(`💰 Permintaan Pencairan — ${wd.group_name}`, html);
  } catch (error) {
    console.error(`[Notification] Error notifying withdrawal request:`, (error as Error).message);
  }
}

export async function notifyWithdrawalStatus(withdrawalId: number, status: 'approved' | 'rejected'): Promise<void> {
  try {
    const result = await pool.query(
      `SELECT w.*, g.name AS group_name, u.name AS winner_name, u.email AS winner_email
       FROM withdrawals w
       JOIN groups g ON g.id = w.group_id
       JOIN users u ON u.id = w.winner_user_id
       WHERE w.id = $1`,
      [withdrawalId]
    );
    const wd = result.rows[0];
    if (!wd) return;

    const html = withdrawalStatus(wd.winner_name, wd.group_name, Number(wd.amount), status);
    const subject = status === 'approved'
      ? `✅ Pencairan Disetujui — ${wd.group_name}`
      : `✕ Pencairan Ditolak — ${wd.group_name}`;
    sendEmail({ to: wd.winner_email, subject, html });
  } catch (error) {
    console.error(`[Notification] Error notifying withdrawal status:`, (error as Error).message);
  }
}
