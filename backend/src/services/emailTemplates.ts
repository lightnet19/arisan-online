/**
 * Email templates for notification events.
 * All templates use inline styles for maximum email client compatibility.
 */

const BASE_STYLES = {
  body: 'font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background-color: #f8fafc; margin: 0; padding: 0;',
  container: 'max-width: 560px; margin: 0 auto; padding: 24px;',
  card: 'background-color: #ffffff; border-radius: 16px; padding: 32px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);',
  header: 'text-align: center; padding-bottom: 24px; border-bottom: 1px solid #e2e8f0; margin-bottom: 24px;',
  logo: 'font-size: 24px; font-weight: 700; color: #0f172a; text-decoration: none;',
  title: 'font-size: 20px; font-weight: 600; color: #0f172a; margin: 0 0 8px 0;',
  subtitle: 'font-size: 14px; color: #64748b; margin: 0 0 24px 0; line-height: 1.5;',
  button: 'display: inline-block; background-color: #0f172a; color: #ffffff !important; text-decoration: none; padding: 12px 24px; border-radius: 12px; font-size: 14px; font-weight: 600;',
  footer: 'text-align: center; padding-top: 24px; font-size: 12px; color: #94a3b8;',
  label: 'font-size: 12px; font-weight: 500; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em;',
  value: 'font-size: 16px; font-weight: 600; color: #0f172a; margin: 4px 0 16px 0;',
  badge: 'display: inline-block; padding: 4px 12px; border-radius: 999px; font-size: 12px; font-weight: 600;',
};

function wrapHtml(title: string, content: string): string {
  return `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>${title}</title></head>
<body style="${BASE_STYLES.body}">
  <div style="${BASE_STYLES.container}">
    <div style="${BASE_STYLES.card}">
      <div style="${BASE_STYLES.header}">
        <a href="{{FRONTEND_URL}}" style="${BASE_STYLES.logo}">Arisan Digital</a>
      </div>
      ${content}
      <div style="${BASE_STYLES.footer}">
        <p style="margin: 0 0 4px 0;">Arisan Digital — Kelola arisan dengan mudah, aman, dan transparan.</p>
        <p style="margin: 0;">&copy; ${new Date().getFullYear()} Arisan Digital</p>
      </div>
    </div>
  </div>
</body>
</html>`.trim();
}

// --- KYC Templates ---

export function kycApproved(name: string): string {
  return wrapHtml('KYC Disetujui', `
    <p style="${BASE_STYLES.title}">✅ KYC Anda Disetujui</p>
    <p style="${BASE_STYLES.subtitle}">Halo <strong>${escapeHtml(name)}</strong>,<br>
    Verifikasi KYC Anda telah disetujui oleh Super Admin. Sekarang Anda dapat mulai membuat grup arisan dan bergabung dengan grup lainnya.</p>
    <div style="text-align: center; margin: 32px 0;">
      <a href="{{FRONTEND_URL}}/dashboard" style="${BASE_STYLES.button}">Buka Dashboard</a>
    </div>
  `);
}

export function kycRejected(name: string): string {
  return wrapHtml('KYC Ditolak', `
    <p style="${BASE_STYLES.title}">✕ KYC Anda Ditolak</p>
    <p style="${BASE_STYLES.subtitle}">Halo <strong>${escapeHtml(name)}</strong>,<br>
    Verifikasi KYC Anda ditolak. Silakan ajukan ulang dengan dokumen yang benar dan pastikan foto KTP serta selfie terlihat jelas.</p>
    <div style="text-align: center; margin: 32px 0;">
      <a href="{{FRONTEND_URL}}/kyc" style="${BASE_STYLES.button}">Ajukan Ulang</a>
    </div>
  `);
}

// --- Invoice Templates ---

export function invoiceCreated(name: string, groupName: string, period: number, amount: number, dueDate: string | null, paymentUrl: string): string {
  return wrapHtml(`Invoice Periode ${period}`, `
    <p style="${BASE_STYLES.title}">📄 Invoice Baru</p>
    <p style="${BASE_STYLES.subtitle}">Halo <strong>${escapeHtml(name)}</strong>,<br>
    Invoice baru telah dibuat untuk grup <strong>${escapeHtml(groupName)}</strong>.</p>
    <div style="background: #f8fafc; border-radius: 12px; padding: 16px; margin: 16px 0;">
      <p style="${BASE_STYLES.label}">Periode</p>
      <p style="${BASE_STYLES.value}">${period}</p>
      <p style="${BASE_STYLES.label}">Total Pembayaran</p>
      <p style="${BASE_STYLES.value}">Rp ${amount.toLocaleString()}</p>
      ${dueDate ? `<p style="${BASE_STYLES.label}">Jatuh Tempo</p><p style="${BASE_STYLES.value}">${new Date(dueDate).toLocaleDateString('id-ID')}</p>` : ''}
    </div>
    <div style="text-align: center; margin: 24px 0;">
      <a href="${paymentUrl || `{{FRONTEND_URL}}/invoices`}" style="${BASE_STYLES.button}">Bayar Sekarang</a>
    </div>
  `);
}

export function invoicePaid(name: string, groupName: string, period: number, amount: number): string {
  return wrapHtml('Pembayaran Diterima', `
    <p style="${BASE_STYLES.title}">✅ Pembayaran Diterima</p>
    <p style="${BASE_STYLES.subtitle}">Halo <strong>${escapeHtml(name)}</strong>,<br>
    Pembayaran invoice periode <strong>${period}</strong> untuk grup <strong>${escapeHtml(groupName)}</strong> telah diterima.</p>
    <div style="background: #f0fdf4; border-radius: 12px; padding: 16px; margin: 16px 0; border: 1px solid #bbf7d0;">
      <p style="${BASE_STYLES.label}">Jumlah Dibayar</p>
      <p style="${BASE_STYLES.value}; color: #16a34a;">Rp ${amount.toLocaleString()}</p>
      <p style="font-size: 13px; color: #16a34a; margin: 0;">✓ LUNAS</p>
    </div>
  `);
}

// --- Lottery Template ---

export function lotteryResult(name: string, groupName: string, period: number, winnerName: string, isWinner: boolean): string {
  if (isWinner) {
    return wrapHtml('🎉 Selamat! Anda Pemenang Undian!', `
      <p style="${BASE_STYLES.title}">🎉 Selamat! Anda Pemenang!</p>
      <p style="${BASE_STYLES.subtitle}">Halo <strong>${escapeHtml(name)}</strong>,<br>
      Anda terpilih sebagai pemenang undian periode <strong>${period}</strong> untuk grup <strong>${escapeHtml(groupName)}</strong>! 🎊</p>
      <div style="background: #fefce8; border-radius: 12px; padding: 16px; margin: 16px 0; text-align: center; border: 1px solid #fde68a;">
        <p style="font-size: 14px; color: #92400e; margin: 0;">🏆 Selamat kepada pemenang!</p>
      </div>
      <div style="text-align: center; margin: 24px 0;">
        <a href="{{FRONTEND_URL}}/groups/${groupName}" style="${BASE_STYLES.button}">Lihat Detail Grup</a>
      </div>
    `);
  }

  return wrapHtml('Hasil Undian', `
    <p style="${BASE_STYLES.title}">🎲 Hasil Undian Periode ${period}</p>
    <p style="${BASE_STYLES.subtitle}">Halo <strong>${escapeHtml(name)}</strong>,<br>
    Undian periode <strong>${period}</strong> untuk grup <strong>${escapeHtml(groupName)}</strong> telah selesai.</p>
    <div style="background: #f8fafc; border-radius: 12px; padding: 16px; margin: 16px 0; text-align: center;">
      <p style="${BASE_STYLES.label}">Pemenang</p>
      <p style="font-size: 20px; font-weight: 700; color: #0f172a; margin: 8px 0;">🏆 ${escapeHtml(winnerName)}</p>
    </div>
    <div style="text-align: center; margin: 24px 0;">
      <a href="{{FRONTEND_URL}}/groups/${groupName}" style="${BASE_STYLES.button}">Lihat Detail</a>
    </div>
  `);
}

// --- Withdrawal Templates ---

export function withdrawalRequest(name: string, groupName: string, amount: number, winnerName: string): string {
  return wrapHtml('Permintaan Pencairan Baru', `
    <p style="${BASE_STYLES.title}">💰 Permintaan Pencairan Baru</p>
    <p style="${BASE_STYLES.subtitle}">Halo <strong>${escapeHtml(name)}</strong>,<br>
    Ada permintaan pencairan baru yang perlu disetujui.</p>
    <div style="background: #f8fafc; border-radius: 12px; padding: 16px; margin: 16px 0;">
      <p style="${BASE_STYLES.label}">Grup</p>
      <p style="${BASE_STYLES.value}">${escapeHtml(groupName)}</p>
      <p style="${BASE_STYLES.label}">Pemenang</p>
      <p style="${BASE_STYLES.value}">${escapeHtml(winnerName)}</p>
      <p style="${BASE_STYLES.label}">Jumlah</p>
      <p style="${BASE_STYLES.value}">Rp ${amount.toLocaleString()}</p>
    </div>
    <div style="text-align: center; margin: 24px 0;">
      <a href="{{FRONTEND_URL}}/admin/withdrawals" style="${BASE_STYLES.button}">Review Pencairan</a>
    </div>
  `);
}

export function withdrawalStatus(name: string, groupName: string, amount: number, status: 'approved' | 'rejected'): string {
  const isApproved = status === 'approved';
  return wrapHtml(isApproved ? 'Pencairan Disetujui' : 'Pencairan Ditolak', `
    <p style="${BASE_STYLES.title}">${isApproved ? '✅' : '✕'} Pencairan ${isApproved ? 'Disetujui' : 'Ditolak'}</p>
    <p style="${BASE_STYLES.subtitle}">Halo <strong>${escapeHtml(name)}</strong>,<br>
    Permintaan pencairan dana untuk grup <strong>${escapeHtml(groupName)}</strong> telah <strong>${isApproved ? 'disetujui' : 'ditolak'}</strong>.</p>
    <div style="background: ${isApproved ? '#f0fdf4' : '#fef2f2'}; border-radius: 12px; padding: 16px; margin: 16px 0; border: 1px solid ${isApproved ? '#bbf7d0' : '#fecaca'};">
      <p style="${BASE_STYLES.label}">Jumlah</p>
      <p style="${BASE_STYLES.value}">Rp ${amount.toLocaleString()}</p>
      <p style="font-size: 13px; color: ${isApproved ? '#16a34a' : '#dc2625'}; margin: 0;">
        ${isApproved ? '✓ Dana akan diproses ke rekening Anda' : 'Silakan hubungi Super Admin untuk informasi lebih lanjut'}
      </p>
    </div>
  `);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
