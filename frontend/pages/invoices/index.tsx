import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ListSkeleton } from '../../components/Skeleton';
import { apiGet, apiPost } from '../../utils/api';
import SEOHead from '../../components/SEOHead';

interface Invoice {
  id: number;
  group_id: number;
  group_name: string;
  period_number: number;
  total_amount: string;
  status: string;
  payment_url?: string;
  due_date?: string;
}

const InvoiceHistoryPage = () => {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshingInvoiceId, setRefreshingInvoiceId] = useState<number | null>(null);
  const [refreshMessage, setRefreshMessage] = useState('');

  const loadInvoices = async (filter = 'all') => {
    setLoading(true);
    setError('');
    setRefreshMessage('');

    const query = filter !== 'all' ? `?status=${filter}` : '';

    try {
      const data = await apiGet<{ invoices: Invoice[] }>(`/api/payments/invoices${query}`);
      setInvoices(data.invoices || []);
    } catch (err: any) {
      setError(err.message || 'Gagal memuat riwayat invoice.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInvoices();
  }, []);

  const handleRefreshInvoice = async (invoiceId: number) => {
    setRefreshingInvoiceId(invoiceId);
    setRefreshMessage('Menyegarkan status invoice...');
    const token = window.localStorage.getItem('arisan_token');
    if (!token) {
      setError('Silakan login terlebih dahulu.');
      setRefreshingInvoiceId(null);
      return;
    }

    try {
      const data = await apiPost<Invoice>(`/api/payments/invoices/${invoiceId}/refresh`);
      setInvoices((current) => current.map((item) => (item.id === invoiceId ? data : item)));
      setRefreshMessage('Status invoice diperbarui.');
    } catch (err: any) {
      setError(err.message || 'Gagal menyegarkan status invoice.');
    } finally {
      setRefreshingInvoiceId(null);
      setTimeout(() => setRefreshMessage(''), 3000);
    }
  };

  if (loading) return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <div className="mb-6 h-8 w-48 animate-pulse rounded bg-slate-200" />
      <ListSkeleton rows={4} />
    </div>
  );
  if (error) return <div className="flex min-h-[60vh] items-center justify-center"><p className="text-red-600">{error}</p></div>;

  return (
    <>
      <SEOHead title="Riwayat Invoice" description="Lihat semua tagihan iuran arisan Anda." path="/invoices" />
      <main className="min-h-screen bg-slate-50 px-6 py-16 text-slate-900">
      <div className="mx-auto max-w-5xl space-y-8">
        <div className="rounded-3xl bg-white p-10 shadow-lg">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-3xl font-semibold">Riwayat Invoice</h1>
              <p className="mt-2 text-slate-600">Lihat semua tagihan pembayaran Anda di sini.</p>
              {refreshMessage && <p className="mt-2 text-sm text-emerald-700">{refreshMessage}</p>}
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <label className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 shadow-sm">
                <span>Status:</span>
                <select
                  value={statusFilter}
                  onChange={(event) => {
                    const value = event.target.value;
                    setStatusFilter(value);
                    loadInvoices(value);
                  }}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-700 focus:outline-none"
                >
                  <option value="all">Semua</option>
                  <option value="paid">Paid</option>
                  <option value="pending">Pending</option>
                  <option value="expired">Expired</option>
                  <option value="failed">Failed</option>
                </select>
              </label>
              <Link href="/dashboard" className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-slate-900 hover:border-slate-300">
                Kembali ke Dashboard
              </Link>
            </div>
          </div>
        </div>

        {invoices.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-600">
            Belum ada invoice yang dibuat.
          </div>
        ) : (
          <div className="grid gap-4">
            {invoices.map((invoice) => (
              <div key={invoice.id} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-slate-300">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="text-xl font-semibold text-slate-900">Invoice #{invoice.id}</h2>
                    <p className="mt-1 text-sm text-slate-500">Grup: {invoice.group_name}</p>
                    <p className="mt-1 text-sm text-slate-500">Periode {invoice.period_number}</p>
                    {invoice.due_date && (
                      <p className="mt-1 text-sm text-slate-500">Jatuh tempo: {new Date(invoice.due_date).toLocaleDateString()}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {invoice.status !== 'paid' && (
                      <button
                        type="button"
                        onClick={() => handleRefreshInvoice(invoice.id)}
                        disabled={refreshingInvoiceId === invoice.id}
                        className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {refreshingInvoiceId === invoice.id ? 'Menyegarkan...' : 'Refresh'}
                      </button>
                    )}
                    <Link
                      href={`/invoices/${invoice.id}`}
                      className="rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      Detail
                    </Link>
                    <span className={`rounded-full px-3 py-1 text-sm font-semibold ${
                      invoice.status === 'paid' ? 'bg-emerald-100 text-emerald-800' : invoice.status === 'pending' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-700'
                    }`}>
                      {invoice.status.toUpperCase()}
                    </span>
                  </div>
                </div>
                <p className="mt-5 text-lg font-semibold text-slate-900">Rp {Number(invoice.total_amount).toLocaleString()}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
    </>
  );
};

export default InvoiceHistoryPage;
