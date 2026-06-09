import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { DetailSkeleton } from '../../components/Skeleton';
import { apiGet, apiPost } from '../../utils/api';
import SEOHead from '../../components/SEOHead';
import { useToast } from '../../components/Toast';

interface Invoice {
  id: number;
  group_id: number;
  group_name?: string;
  period_number: number;
  base_amount: string;
  platform_fee: string;
  late_penalty?: string;
  total_amount: string;
  status: string;
  payment_provider?: string;
  payment_url?: string;
  pg_reference?: string;
  due_date?: string;
  created_at?: string;
  updated_at?: string;
}

const InvoicePage = () => {
  const router = useRouter();
  const { id } = router.query;
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const { showToast } = useToast();

  const loadInvoice = async (invoiceId: string | string[]) => {
    const invoiceIdParam = Array.isArray(invoiceId) ? invoiceId[0] : invoiceId;
    setLoading(true);
    setError('');
    setStatusMessage('');

    try {
      const data = await apiGet<Invoice>(`/api/payments/invoices/${invoiceIdParam}`);
      setInvoice(data);
    } catch (err: any) {
      setError(err.message || 'Gagal memuat invoice.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!id) return;
    loadInvoice(id);
  }, [id]);

  const refreshInvoiceStatus = async (options: { silent?: boolean } = {}) => {
    const invoiceIdParam = Array.isArray(id) ? id[0] : id;
    if (!invoiceIdParam) return;
    if (!options.silent) {
      setRefreshing(true);
      setStatusMessage('Menyegarkan status pembayaran...');
    }

    try {
      const data = await apiPost<Invoice>(`/api/payments/invoices/${invoiceIdParam}/refresh`);
      setInvoice(data);
      if (!options.silent) {
        setStatusMessage('Status invoice berhasil diperbarui.');
      }
    } catch {
      if (!options.silent) {
        setError('Gagal menyegarkan status invoice.');
      }
    } finally {
      if (!options.silent) {
        setRefreshing(false);
      }
    }
  };

  useEffect(() => {
    if (invoice?.status !== 'pending') return;

    const interval = window.setInterval(() => {
      refreshInvoiceStatus({ silent: true });
    }, 15000);

    return () => {
      window.clearInterval(interval);
    };
  }, [invoice?.status, id]);

  const handlePay = () => {
    if (!invoice) return;
    if (invoice.payment_url) {
      window.open(invoice.payment_url, '_blank');
      return;
    }
    showToast('Link pembayaran belum tersedia. Silakan buat invoice ulang atau hubungi admin.', 'warning');
  };

  if (error) return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6">
      <p className="text-4xl">📄</p>
      <p className="text-lg font-semibold text-slate-900">Invoice tidak ditemukan</p>
      <p className="text-sm text-slate-500">{error}</p>
      <Link href="/invoices" className="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white">
        Kembali ke Riwayat Invoice
      </Link>
    </div>
  );
  if (loading || !invoice) return <DetailSkeleton />;

  return (
    <>
      <SEOHead title={invoice ? `Invoice #${invoice.id}` : 'Invoice'} description="Detail tagihan iuran arisan." />
      <main className="min-h-screen bg-slate-50 px-6 py-16 text-slate-900">
      <div className="mx-auto max-w-3xl space-y-8">
        <div className="rounded-3xl bg-white p-10 shadow-lg">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-3xl font-semibold">Invoice #{invoice.id}</h1>
              <p className="mt-2 text-slate-600">Periode {invoice.period_number} • Status {invoice.status.toUpperCase()}</p>
              {statusMessage && <p className="mt-2 text-sm text-slate-500">{statusMessage}</p>}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className={`rounded-full px-3 py-1 text-sm font-semibold ${
                invoice.status === 'paid'
                  ? 'bg-emerald-100 text-emerald-800'
                  : invoice.status === 'pending'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-red-100 text-red-700'
              }`}>
                {invoice.status.toUpperCase()}
              </span>
              {invoice.status === 'pending' && (
                <p className="text-sm text-slate-500">Status akan disinkronkan otomatis setiap 15 detik.</p>
              )}
              {invoice.status !== 'paid' && (
                <button
                  type="button"
                  onClick={() => refreshInvoiceStatus()}
                  disabled={refreshing}
                  className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {refreshing ? 'Menyegarkan...' : 'Refresh Status'}
                </button>
              )}
            </div>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6">
              <p className="text-sm text-slate-500">Jumlah Iuran</p>
              <p className="mt-2 text-2xl font-semibold text-slate-900">Rp {Number(invoice.base_amount).toLocaleString()}</p>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6">
              <p className="text-sm text-slate-500">Biaya Platform</p>
              <p className="mt-2 text-2xl font-semibold text-slate-900">Rp {Number(invoice.platform_fee).toLocaleString()}</p>
            </div>
            {Number(invoice.late_penalty) > 0 && (
              <div className="rounded-3xl border border-red-200 bg-red-50 p-6">
                <p className="text-sm text-red-600 font-medium">Denda Keterlambatan</p>
                <p className="mt-2 text-2xl font-semibold text-red-700">+ Rp {Number(invoice.late_penalty).toLocaleString()}</p>
                {invoice.due_date && (
                  <p className="mt-1 text-xs text-red-500">Melewati jatuh tempo {new Date(invoice.due_date).toLocaleDateString()}</p>
                )}
              </div>
            )}
            <div className={`rounded-3xl border ${Number(invoice.late_penalty) > 0 ? 'border-red-200' : 'border-slate-200'} bg-slate-50 p-6 sm:col-span-2`}>
              <p className="text-sm text-slate-500">Total Dibayar</p>
              <p className="mt-2 text-3xl font-semibold text-slate-900">Rp {Number(invoice.total_amount).toLocaleString()}</p>
            </div>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6">
              <p className="text-sm text-slate-500">Grup</p>
              <p className="mt-2 font-semibold text-slate-900">{invoice.group_name || `ID ${invoice.group_id}`}</p>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6">
              <p className="text-sm text-slate-500">Pembayaran via</p>
              <p className="mt-2 font-semibold text-slate-900">{invoice.payment_provider || 'Tergantung provider'}</p>
            </div>
            {invoice.pg_reference && (
              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6">
                <p className="text-sm text-slate-500">Referensi Pembayaran</p>
                <p className="mt-2 text-slate-900">{invoice.pg_reference}</p>
              </div>
            )}
            {invoice.due_date && (
              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6">
                <p className="text-sm text-slate-500">Jatuh Tempo</p>
                <p className="mt-2 text-slate-900">{new Date(invoice.due_date).toLocaleDateString()}</p>
              </div>
            )}
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={handlePay}
              className="rounded-3xl bg-slate-900 px-6 py-3 text-white hover:bg-slate-800 transition"
            >
              {invoice.status === 'paid' ? 'Lihat Bukti Pembayaran' : 'Bayar Sekarang'}
            </button>
            <Link href="/dashboard" className="text-sm font-medium text-slate-600 hover:text-slate-900">
              Kembali ke Dashboard
            </Link>
          </div>
        </div>
      </div>
    </main>
    </>
  );
};

export default InvoicePage;
