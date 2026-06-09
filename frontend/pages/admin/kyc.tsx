import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiGet, apiPatch } from '../../utils/api';
import SEOHead from '../../components/SEOHead';

interface KycItem {
  id: number;
  name: string;
  email: string;
  bank_account: string;
  ktp_url: string;
  selfie_url: string;
  created_at: string;
}

const AdminKycPage = () => {
  const [pending, setPending] = useState<KycItem[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const token = typeof window !== 'undefined' ? window.localStorage.getItem('arisan_token') : null;

  async function loadPending() {
    setLoading(true);
    setError('');
    try {
      const data = await apiGet<{ pending: KycItem[] }>('/api/admin/kyc/pending');
      setPending(data.pending || []);
    } catch (err: any) {
      setError(err.message || 'Gagal memuat data KYC');
      setPending([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPending();
  }, []);

  async function handleReview(userId: number, action: 'approve' | 'reject') {
    setLoading(true);
    setError('');
    try {
      await apiPatch(`/api/admin/kyc/${userId}/${action}`);
      loadPending();
    } catch (err: any) {
      setError(err.message || `Gagal ${action}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <SEOHead title="Admin — Verifikasi KYC" description="Review dan verifikasi dokumen KYC pengguna." path="/admin/kyc" />
      <main className="min-h-screen bg-slate-50 px-6 py-16 text-slate-900">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="rounded-3xl bg-white p-10 shadow-lg">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-3xl font-semibold">Admin KYC Pending</h1>
              <p className="mt-2 text-slate-600">Review dokumen KYC dan setujui atau tolak pengguna.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/dashboard" className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-slate-900 hover:border-slate-300">
                Kembali ke Dashboard
              </Link>
              <Link href="/admin/withdrawals" className="rounded-2xl bg-slate-900 px-5 py-3 text-white hover:bg-slate-800">
                Lihat Withdrawals
              </Link>
            </div>
          </div>

          {error && <p className="mt-6 rounded-2xl bg-red-50 px-5 py-4 text-sm text-red-700">{error}</p>}

          <div className="mt-6 overflow-hidden rounded-3xl border border-slate-200 bg-slate-50">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-white">
                <tr>
                  <th className="px-6 py-4 font-semibold text-slate-700">User</th>
                  <th className="px-6 py-4 font-semibold text-slate-700">Email</th>
                  <th className="px-6 py-4 font-semibold text-slate-700">Bank</th>
                  <th className="px-6 py-4 font-semibold text-slate-700">Dokumen</th>
                  <th className="px-6 py-4 font-semibold text-slate-700">Diajukan</th>
                  <th className="px-6 py-4 font-semibold text-slate-700">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {pending.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                      {loading ? 'Memuat data...' : 'Tidak ada KYC pending saat ini.'}
                    </td>
                  </tr>
                ) : (
                  pending.map((item) => (
                    <tr key={item.id}>
                      <td className="px-6 py-4 text-slate-700">{item.name}</td>
                      <td className="px-6 py-4 text-slate-700">{item.email}</td>
                      <td className="px-6 py-4 text-slate-700">{item.bank_account}</td>
                      <td className="px-6 py-4 text-slate-700 space-y-1">
                        <a href={item.ktp_url} target="_blank" rel="noreferrer" className="text-slate-600 hover:text-slate-900 underline">
                          Lihat KTP
                        </a>
                        <a href={item.selfie_url} target="_blank" rel="noreferrer" className="text-slate-600 hover:text-slate-900 underline">
                          Lihat Selfie
                        </a>
                      </td>
                      <td className="px-6 py-4 text-slate-700">{new Date(item.created_at).toLocaleDateString()}</td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-2">
                          <button
                            disabled={loading}
                            onClick={() => handleReview(item.id, 'approve')}
                            className="rounded-2xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                          >
                            Approve
                          </button>
                          <button
                            disabled={loading}
                            onClick={() => handleReview(item.id, 'reject')}
                            className="rounded-2xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                          >
                            Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
    </>
  );
};

export default AdminKycPage;
