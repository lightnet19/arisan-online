import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiGet } from '../../utils/api';
import SEOHead from '../../components/SEOHead';
interface WithdrawalItem {
  id: number;
  group_id: number;
  group_name: string;
  lottery_result_id: number;
  amount: number;
  status: string;
  winner_name: string;
  winner_email: string;
  approved_by_name?: string;
  disbursed_at?: string;
  created_at: string;
}

const WithdrawalHistoryPage = () => {
  const [withdrawals, setWithdrawals] = useState<WithdrawalItem[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadWithdrawals = async (filter: string) => {
    setLoading(true);
    setError('');

    const query = filter !== 'all' ? `?status=${filter}` : '';

    try {
      const data = await apiGet<{ withdrawals: WithdrawalItem[] }>(`/api/admin/withdrawals${query}`);
      setWithdrawals(data.withdrawals || []);
    } catch (err: any) {
      setError(err.message || 'Gagal memuat data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWithdrawals(statusFilter);
  }, [statusFilter]);

  const statusBadge = (status: string) => {
    const styles: Record<string, string> = {
      approved: 'bg-emerald-100 text-emerald-700',
      pending: 'bg-amber-100 text-amber-800',
      rejected: 'bg-red-100 text-red-700',
    };
    return (
      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${styles[status] || 'bg-slate-100 text-slate-700'}`}>
        {status.toUpperCase()}
      </span>
    );
  };

  if (loading) return <div className="flex min-h-[60vh] items-center justify-center"><p className="text-slate-500">Memuat data pencairan...</p></div>;

  return (
    <>
      <SEOHead title="Riwayat Pencairan" description="Lihat riwayat permintaan pencairan dana arisan." path="/withdrawals" />
      <div className="mx-auto max-w-5xl px-6 py-10">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold">Riwayat Pencairan</h1>
          <p className="mt-1 text-slate-600">Semua permintaan pencairan dana.</p>
        </div>
        <div className="flex gap-3">
          <label className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 shadow-sm">
            <span>Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-700 focus:outline-none"
            >
              <option value="all">Semua</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </label>
          <Link href="/dashboard" className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:border-slate-300">
            ← Dashboard
          </Link>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-3xl bg-amber-50 p-6 text-sm text-amber-800">
          {error}
        </div>
      )}

      {withdrawals.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-600">
          Belum ada permintaan pencairan.
        </div>
      ) : (
        <div className="grid gap-4">
          {withdrawals.map((w) => (
            <div key={w.id} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-slate-300">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900">{w.group_name || `Group #${w.group_id}`}</h2>
                  <p className="mt-1 text-sm text-slate-500">Pemenang: {w.winner_name}</p>
                </div>
                <div className="flex items-center gap-2">
                  {statusBadge(w.status)}
                  <Link href={`/groups/${w.group_id}`} className="rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800">
                    Lihat Grup
                  </Link>
                </div>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <p className="text-sm text-slate-700">Jumlah: <strong>Rp {w.amount.toLocaleString()}</strong></p>
                <p className="text-sm text-slate-500">Diajukan: {new Date(w.created_at).toLocaleDateString()}</p>
                {w.disbursed_at && (
                  <p className="text-sm text-emerald-700">Dicairkan: {new Date(w.disbursed_at).toLocaleDateString()}</p>
                )}
              </div>
              {w.approved_by_name && (
                <p className="mt-3 text-xs text-slate-400">Di-review oleh: {w.approved_by_name}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
    </>
  );
};

export default WithdrawalHistoryPage;
