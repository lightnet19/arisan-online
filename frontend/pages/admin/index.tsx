import Link from 'next/link';
import { useEffect, useState, useMemo, memo } from 'react';
import { apiGet } from '../../utils/api';
import SEOHead from '../../components/SEOHead';

interface AdminStats {
  totalUsers: number;
  pendingKyc: number;
  approvedKyc: number;
  totalGroups: number;
  activeGroups: number;
  totalInvoices: number;
  paidInvoices: number;
  totalCollected: number;
  pendingWithdrawals: number;
  totalWithdrawn: number;
  recentRegistrations: { date: string; count: number }[];
  recentPayments: { date: string; count: number }[];
}

const MiniBarChart = memo(function MiniBarChart({ data, label, color }: { data: { date: string; count: number }[]; label: string; color: string }) {
  const max = Math.max(...data.map((d) => d.count), 1);
  const days = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

  return (
    <div>
      <p className="mb-3 text-xs font-medium text-slate-500">{label}</p>
      <div className="flex items-end gap-2">
        {data.map((d, i) => {
          const day = new Date(d.date).getDay();
          return (
            <div key={d.date} className="flex flex-1 flex-col items-center gap-1">
              <span className="text-[10px] font-medium text-slate-500">{d.count}</span>
              <div
                className="w-full rounded-t-sm transition-all"
                style={{
                  height: `${Math.max((d.count / max) * 48, 4)}px`,
                  backgroundColor: color,
                  opacity: 0.7 + (d.count / max) * 0.3,
                }}
              />
              <span className="text-[9px] text-slate-400">{days[day]}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
});

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadStats() {
      try {
        const data = await apiGet<AdminStats>('/api/admin/stats');
        setStats(data);
      } catch (err: any) {
        setError(err.message || 'Gagal memuat statistik');
      }
      setLoading(false);
    }
    loadStats();
  }, []);

  if (loading) return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="mb-6 h-8 w-56 animate-pulse rounded bg-slate-200" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-28 animate-pulse rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200" />
        ))}
      </div>
    </div>
  );

  if (error) return <div className="p-10 text-center text-red-600">{error}</div>;
  if (!stats) return null;

  const statCards = useMemo(() => [
    { label: 'Total Pengguna', value: stats.totalUsers, sub: `${stats.approvedKyc} terverifikasi`, color: 'text-slate-900' },
    { label: 'KYC Pending', value: stats.pendingKyc, sub: 'Menunggu verifikasi', color: 'text-amber-600' },
    { label: 'Grup Aktif', value: stats.activeGroups, sub: `${stats.totalGroups} total grup`, color: 'text-emerald-600' },
    { label: 'Invoice Dibayar', value: stats.paidInvoices, sub: `${stats.totalInvoices} total invoice`, color: 'text-blue-600' },
    { label: 'Total Terkumpul', value: `Rp ${stats.totalCollected.toLocaleString()}`, sub: 'Dari semua grup', color: 'text-emerald-600' },
    { label: 'Withdrawal Pending', value: stats.pendingWithdrawals, sub: 'Menunggu persetujuan', color: 'text-amber-600' },
    { label: 'Total Dicairkan', value: `Rp ${stats.totalWithdrawn.toLocaleString()}`, sub: 'Withdrawal approved', color: 'text-slate-900' },
    { label: 'Users Approved KYC', value: stats.approvedKyc, sub: `${Math.round((stats.approvedKyc / Math.max(stats.totalUsers, 1)) * 100)}% dari total`, color: 'text-emerald-600' },
  ], [stats]);

  return (
    <>
      <SEOHead title="Admin — Panel" description="Dashboard admin Arisan Digital — statistik dan akses cepat." path="/admin" />
      <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold">Admin Panel</h1>
          <p className="mt-1 text-slate-600">Ringkasan platform dan akses cepat ke manajemen.</p>
        </div>
        <Link href="/dashboard" className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:border-slate-300">
          ← Dashboard
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => (
          <div key={card.label} className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{card.label}</p>
            <p className={`mt-2 text-2xl font-bold ${card.color}`}>{card.value}</p>
            <p className="mt-1 text-xs text-slate-400">{card.sub}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <MiniBarChart data={stats.recentRegistrations} label="Pendaftaran Baru (7 hari)" color="#3b82f6" />
        </div>
        <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <MiniBarChart data={stats.recentPayments} label="Pembayaran (7 hari)" color="#10b981" />
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/admin/kyc" className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200 transition hover:ring-2 hover:ring-amber-300">
          <p className="text-sm font-semibold text-slate-900">Verifikasi KYC</p>
          <p className="mt-1 text-xs text-slate-500">{stats.pendingKyc} menunggu</p>
        </Link>
        <Link href="/admin/withdrawals" className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200 transition hover:ring-2 hover:ring-blue-300">
          <p className="text-sm font-semibold text-slate-900">Approval Pencairan</p>
          <p className="mt-1 text-xs text-slate-500">{stats.pendingWithdrawals} menunggu</p>
        </Link>
        <Link href="/admin/users" className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200 transition hover:ring-2 hover:ring-slate-300">
          <p className="text-sm font-semibold text-slate-900">Daftar Pengguna</p>
          <p className="mt-1 text-xs text-slate-500">{stats.totalUsers} total</p>
        </Link>
        <Link href="/admin/audit-logs" className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200 transition hover:ring-2 hover:ring-slate-300">
          <p className="text-sm font-semibold text-slate-900">Audit Log</p>
          <p className="mt-1 text-xs text-slate-500">Riwayat aktivitas</p>
        </Link>
      </div>
    </div>
    </>
  );
}
