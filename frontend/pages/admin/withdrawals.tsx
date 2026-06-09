import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiGet, apiPatch } from '../../utils/api';
import SEOHead from '../../components/SEOHead';

interface WithdrawalItem {
  id: number;
  group_id: number;
  group_name?: string;
  lottery_result_id: number;
  winner_user_id: number;
  amount: number;
  status: string;
  winner_name: string;
  winner_email: string;
  approved_by_name?: string;
  payment_provider?: string;
  provider_reference?: string;
  disbursed_at?: string;
  created_at: string;
}

const AdminWithdrawalsPage = () => {
  const [withdrawals, setWithdrawals] = useState<WithdrawalItem[]>([]);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  // Confirmation modal
  const [confirmModal, setConfirmModal] = useState<{ id: number; action: 'approve' | 'reject'; name: string } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState('');

  const token = typeof window !== 'undefined' ? window.localStorage.getItem('arisan_token') : null;

  async function loadWithdrawals() {
    setLoading(true);
    setError('');
    try {
      const data = await apiGet<{ withdrawals: WithdrawalItem[] }>(`/api/admin/withdrawals?status=${statusFilter}`);
      setWithdrawals(data.withdrawals || []);
    } catch (err: any) {
      setError(err.message || 'Gagal memuat withdrawal');
      setWithdrawals([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadWithdrawals();
  }, [statusFilter]);

  const handleConfirmAction = async () => {
    if (!confirmModal) return;
    setActionLoading(true);
    setActionMessage('');
    setError('');

    try {
      const data = await apiPatch<any>(`/api/admin/withdrawals/${confirmModal.id}/${confirmModal.action}`);
      setActionMessage(
        confirmModal.action === 'approve'
          ? `✅ Pencairan #${confirmModal.id} berhasil disetujui! ${data.disbursement?.disbursementReference ? `Ref: ${data.disbursement.disbursementReference}` : ''}`
          : `✅ Pencairan #${confirmModal.id} berhasil ditolak.`
      );
      setConfirmModal(null);
      setTimeout(() => setActionMessage(''), 5000);
      loadWithdrawals();
    } catch (err: any) {
      setError(err.message || 'Gagal melakukan aksi');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <>
      <SEOHead title="Admin — Pencairan" description="Kelola dan setujui permintaan pencairan dana." path="/admin/withdrawals" />
      <main className="min-h-screen bg-slate-50 px-6 py-16 text-slate-900">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="rounded-3xl bg-white p-10 shadow-lg">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-3xl font-semibold">Admin Withdrawals</h1>
              <p className="mt-2 text-slate-600">Pantau dan approve atau reject permintaan pencairan.</p>
              {actionMessage && (
                <div className="mt-3 rounded-2xl bg-emerald-50 px-5 py-3 text-sm text-emerald-800">{actionMessage}</div>
              )}
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/dashboard" className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-slate-900 hover:border-slate-300">
                Kembali ke Dashboard
              </Link>
              <Link href="/admin/kyc" className="rounded-2xl bg-slate-900 px-5 py-3 text-white hover:bg-slate-800">
                Lihat KYC Pending
              </Link>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <label className="font-medium text-slate-700">Filter status:</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-2xl border border-slate-200 bg-white px-4 py-3"
            >
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          {error && <p className="mt-6 rounded-2xl bg-red-50 px-5 py-4 text-sm text-red-700">{error}</p>}

          <div className="mt-6 overflow-hidden rounded-3xl border border-slate-200 bg-slate-50">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-white">
                <tr>
                  <th className="px-6 py-4 font-semibold text-slate-700">ID</th>
                  <th className="px-6 py-4 font-semibold text-slate-700">Group</th>
                  <th className="px-6 py-4 font-semibold text-slate-700">Winner</th>
                  <th className="px-6 py-4 font-semibold text-slate-700">Jumlah</th>
                  <th className="px-6 py-4 font-semibold text-slate-700">Provider</th>
                  <th className="px-6 py-4 font-semibold text-slate-700">Status</th>
                  <th className="px-6 py-4 font-semibold text-slate-700">Dibuat</th>
                  <th className="px-6 py-4 font-semibold text-slate-700">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {withdrawals.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-12 text-center text-slate-500">
                      {loading ? 'Memuat data...' : 'Tidak ada permintaan withdrawal untuk status ini.'}
                    </td>
                  </tr>
                ) : (
                  withdrawals.map((withdrawal) => (
                    <tr key={withdrawal.id}>
                      <td className="px-6 py-4 text-slate-700">{withdrawal.id}</td>
                      <td className="px-6 py-4 text-slate-700">{withdrawal.group_name || withdrawal.group_id}</td>
                      <td className="px-6 py-4 text-slate-700">
                        <div>{withdrawal.winner_name}</div>
                        <div className="text-sm text-slate-500">{withdrawal.winner_email}</div>
                      </td>
                      <td className="px-6 py-4 text-slate-700">Rp {withdrawal.amount.toLocaleString()}</td>
                      <td className="px-6 py-4 text-slate-700">{withdrawal.payment_provider || '-'}</td>
                      <td className="px-6 py-4 text-slate-700 capitalize">{withdrawal.status}</td>
                      <td className="px-6 py-4 text-slate-700">{new Date(withdrawal.created_at).toLocaleDateString()}</td>
                      <td className="px-6 py-4">
                        {withdrawal.status === 'pending' ? (
                          <div className="flex flex-wrap gap-2">
                            <button
                              disabled={loading}
                              onClick={() => setConfirmModal({ id: withdrawal.id, action: 'approve', name: withdrawal.winner_name })}
                              className="rounded-2xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                            >
                              Approve
                            </button>
                            <button
                              disabled={loading}
                              onClick={() => setConfirmModal({ id: withdrawal.id, action: 'reject', name: withdrawal.winner_name })}
                              className="rounded-2xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-1 text-sm text-slate-500">
                            <div>{withdrawal.approved_by_name || 'Selesai'}</div>
                            {withdrawal.provider_reference && <div>Ref: {withdrawal.provider_reference}</div>}
                            {withdrawal.disbursed_at && <div>Dicairkan: {new Date(withdrawal.disbursed_at).toLocaleDateString()}</div>}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {confirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl">
            <h3 className="text-xl font-semibold">
              {confirmModal.action === 'approve' ? 'Setujui Pencairan' : 'Tolak Pencairan'}
            </h3>
            <p className="mt-3 text-sm text-slate-600">
              {confirmModal.action === 'approve'
                ? `Setujui pencairan #${confirmModal.id} untuk ${confirmModal.name}? Dana akan diproses melalui payment gateway.`
                : `Tolak pencairan #${confirmModal.id} untuk ${confirmModal.name}?`}
            </p>
            <div className="mt-6 flex gap-3">
              <button
                onClick={handleConfirmAction}
                disabled={actionLoading}
                className={`rounded-2xl px-5 py-3 text-sm font-semibold text-white disabled:opacity-60 ${
                  confirmModal.action === 'approve' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-red-600 hover:bg-red-700'
                }`}
              >
                {actionLoading ? 'Memproses...' : confirmModal.action === 'approve' ? 'Ya, Setujui' : 'Ya, Tolak'}
              </button>
              <button
                onClick={() => setConfirmModal(null)}
                disabled={actionLoading}
                className="rounded-2xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:border-slate-300"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
    </>
  );
};

export default AdminWithdrawalsPage;
