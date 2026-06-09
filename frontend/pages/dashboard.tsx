import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CardSkeleton } from '../components/Skeleton';
import { apiGet, getToken } from '../utils/api';
import SEOHead from '../components/SEOHead';

interface Group {
  id: number;
  name: string;
  type: string;
  cycle: string;
  base_amount: string;
  invite_code: string;
  status: string;
}

interface UserToken {
  id: number;
  email: string;
  role: string;
}

function parseJwt(token: string): UserToken | null {
  try {
    const payload = token.split('.')[1];
    const decoded = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(decodeURIComponent(decoded.split('').map((c) => `%${('00' + c.charCodeAt(0).toString(16)).slice(-2)}`).join('')));
  } catch {
    return null;
  }
}

const DashboardPage = () => {
  const [groups, setGroups] = useState<Group[]>([]);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [kycStatus, setKycStatus] = useState<string | null>(null);
  const [pendingWithdrawals, setPendingWithdrawals] = useState(0);
  const [pendingKyc, setPendingKyc] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setError('Anda belum login. Silakan masuk terlebih dahulu.');
      setLoading(false);
      return;
    }

    const user = parseJwt(token);
    setUserRole(user?.role || null);

    async function loadData() {
      try {
        const kycData = await apiGet<{ kyc_status: string }>('/api/kyc');
        if (kycData.kyc_status) setKycStatus(kycData.kyc_status);
      } catch { /* ignore */ }

      try {
        const groupsData = await apiGet<{ groups: Group[] }>('/api/groups');
        setGroups(groupsData.groups || []);
      } catch {
        setError('Gagal memuat grup. Pastikan backend berjalan.');
      }

      if (user?.role === 'super_admin') {
        try {
          const wdData = await apiGet<{ withdrawals: any[] }>('/api/admin/withdrawals?status=pending');
          setPendingWithdrawals(wdData.withdrawals?.length || 0);
        } catch { /* ignore */ }
        try {
          const kycPendingData = await apiGet<{ pending: any[] }>('/api/admin/kyc/pending');
          setPendingKyc(kycPendingData.pending?.length || 0);
        } catch { /* ignore */ }
      }

      setLoading(false);
    }

    loadData();
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-6 py-10">
        <div className="mb-8 h-8 w-48 animate-pulse rounded bg-slate-200" />
        <div className="mb-8 flex gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-12 w-32 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="rounded-3xl bg-white p-10 shadow-lg text-center">
          <p className="text-red-600">{error}</p>
          <Link href="/login" className="mt-4 inline-block rounded-2xl bg-slate-900 px-5 py-3 text-white">
            Login
          </Link>
        </div>
      </div>
    );
  }

  const kycBadge = (status: string | null) => {
    if (!status) return null;
    const styles: Record<string, string> = {
      approved: 'bg-emerald-100 text-emerald-700',
      pending: 'bg-amber-100 text-amber-800',
      rejected: 'bg-red-100 text-red-700',
    };
    return (
      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${styles[status] || 'bg-slate-100 text-slate-700'}`}>
        KYC: {status.toUpperCase()}
      </span>
    );
  };

  return (
    <>
      <SEOHead title="Dashboard" description="Ringkasan grup arisan, status KYC, dan aktivitas terbaru Anda." path="/dashboard" />
      <div className="mx-auto max-w-5xl px-6 py-10">
      {/* Welcome + KYC Status */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold">Dashboard</h1>
          <p className="mt-1 text-slate-600">Kelola grup, invoice, dan KYC Anda.</p>
        </div>
        {kycStatus && kycBadge(kycStatus)}
      </div>

      {/* Quick Actions */}
      <div className="mb-8 flex flex-wrap gap-3">
        <Link href="/create-group" className="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800">
          + Buat Grup
        </Link>
        <Link href="/join-group" className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition hover:border-slate-300">
          Gabung Grup
        </Link>
        <Link href="/kyc" className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition hover:border-slate-300">
          {kycStatus === 'approved' ? 'Lihat KYC' : 'Ajukan KYC'}
        </Link>
        <Link href="/invoices" className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition hover:border-slate-300">
          Riwayat Invoice
        </Link>
        <Link href="/lottery-history" className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition hover:border-slate-300">
          Riwayat Undian
        </Link>
        <Link href="/withdrawals" className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition hover:border-slate-300">
          Riwayat Pencairan
        </Link>
        {userRole === 'super_admin' && (
          <>
            <Link href="/admin" className="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800">
              Admin Panel
            </Link>
            <Link href="/admin/withdrawals" className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition hover:border-slate-300">
              Admin Withdrawals
            </Link>
            <Link href="/admin/kyc" className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition hover:border-slate-300">
              Admin KYC
            </Link>
          </>
        )}
      </div>

      {/* Admin Stats */}
      {userRole === 'super_admin' && (
        <div className="mb-8 grid gap-4 sm:grid-cols-2">
          <Link href="/admin/withdrawals" className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200 transition hover:ring-2 hover:ring-slate-400">
            <p className="text-sm font-medium text-slate-500">Pending Withdrawal</p>
            <p className="mt-3 text-3xl font-semibold text-slate-900">{pendingWithdrawals}</p>
            <p className="mt-2 text-sm text-slate-500">Permintaan pencairan menunggu persetujuan.</p>
          </Link>
          <Link href="/admin/kyc" className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200 transition hover:ring-2 hover:ring-slate-400">
            <p className="text-sm font-medium text-slate-500">Pending KYC</p>
            <p className="mt-3 text-3xl font-semibold text-slate-900">{pendingKyc}</p>
            <p className="mt-2 text-sm text-slate-500">Pengajuan KYC baru yang perlu ditinjau.</p>
          </Link>
        </div>
      )}

      {/* Latest Lottery Results */}
      <LatestLotteryWidget />

      {/* Groups Section */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold">Grup Anda</h2>
          <span className="text-sm text-slate-500">{groups.length} grup</span>
        </div>

        {groups.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <p className="text-slate-600">Belum ada grup.</p>
            <p className="mt-2 text-sm text-slate-500">Buat grup baru atau bergabung dengan kode undangan.</p>
            <div className="mt-6 flex justify-center gap-3">
              <Link href="/create-group" className="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white">
                Buat Grup
              </Link>
              <Link href="/join-group" className="rounded-2xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-900">
                Gabung Grup
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {groups.map((group) => (
              <Link
                key={group.id}
                href={`/groups/${group.id}`}
                className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:ring-2 hover:ring-slate-300"
              >
                <div className="flex items-start justify-between">
                  <h3 className="text-xl font-semibold">{group.name}</h3>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                    {group.status}
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-600">
                  {group.type === 'money' ? 'Arisan Uang' : 'Arisan Barang'} &middot; {group.cycle === 'weekly' ? 'Mingguan' : 'Bulanan'}
                </p>
                <p className="mt-4 text-lg font-semibold text-slate-900">Rp {Number(group.base_amount).toLocaleString()}</p>
                <p className="mt-1 text-xs text-slate-400">Kode: {group.invite_code}</p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
    </>
  );
};

/** Widget to show latest 3 lottery results for the current user */
function LatestLotteryWidget() {
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const data = await apiGet<{ results: any[] }>('/api/groups/my/lottery-results');
        setResults((data.results || []).slice(0, 3));
      } catch { /* ignore */ }
      setLoading(false);
    }
    load();
  }, []);

  if (loading || results.length === 0) return null;

  return (
    <section className="mb-8">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-semibold">Undian Terbaru</h2>
        <Link href="/lottery-history" className="text-sm font-medium text-slate-500 hover:text-slate-900">
          Lihat semua →
        </Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {results.map((r: any) => (
          <Link
            key={r.id}
            href={`/groups/${r.group_id}`}
            className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:ring-2 hover:ring-emerald-200"
          >
            <p className="text-xs font-medium text-emerald-600">Periode {r.period_number}</p>
            <p className="mt-2 font-semibold text-slate-900">{r.group_name || `Group #${r.group_id}`}</p>
            <p className="mt-1 text-sm text-slate-600">🏆 {r.winner?.name || r.winner_name}</p>
            <p className="mt-2 text-xs text-slate-400">{new Date(r.drawn_at).toLocaleDateString()}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

export default DashboardPage;
