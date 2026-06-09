import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ListSkeleton } from '../../components/Skeleton';
import { apiGet } from '../../utils/api';
import SEOHead from '../../components/SEOHead';

interface AuditLogItem {
  id: number;
  user_id: number;
  user_name: string;
  user_email: string;
  action: string;
  entity_type: string;
  entity_id: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

const ACTION_LABELS: Record<string, string> = {
  'auth.register': 'Pendaftaran',
  'auth.login': 'Login',
  'kyc.submit': 'KYC Submit',
  'kyc.approve': 'KYC Approve',
  'kyc.reject': 'KYC Reject',
  'group.create': 'Buat Grup',
  'group.join': 'Gabung Grup',
  'invoice.create': 'Buat Invoice',
  'invoice.pay': 'Pembayaran',
  'invoice.expire': 'Invoice Expired',
  'lottery.draw': 'Undian',
  'withdrawal.request': 'Pengajuan Pencairan',
  'withdrawal.approve': 'Pencairan Disetujui',
  'withdrawal.reject': 'Pencairan Ditolak',
};

export default function AuditLogPage() {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [actionFilter, setActionFilter] = useState('');
  const [entityFilter, setEntityFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const totalPages = Math.ceil(total / limit);

  const loadLogs = async () => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('limit', String(limit));
    if (actionFilter) params.set('action', actionFilter);
    if (entityFilter) params.set('entity_type', entityFilter);

    try {
      const data = await apiGet<{ logs: AuditLogItem[]; total: number }>(`/api/admin/audit-logs?${params}`);
      setLogs(data.logs || []);
      setTotal(data.total || 0);
    } catch (err: any) {
      setError(err.message || 'Gagal memuat log');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, [page, actionFilter, entityFilter]);

  const actionColor = (action: string) => {
    if (action.includes('approve') || action.includes('pay')) return 'text-emerald-600 bg-emerald-50';
    if (action.includes('reject') || action.includes('expire')) return 'text-red-600 bg-red-50';
    if (action.includes('create') || action.includes('register')) return 'text-blue-600 bg-blue-50';
    if (action.includes('draw') || action.includes('submit')) return 'text-amber-600 bg-amber-50';
    return 'text-slate-600 bg-slate-50';
  };

  return (
    <>
      <SEOHead title="Admin — Audit Log" description="Riwayat aktivitas pengguna di platform Arisan Digital." path="/admin/audit-logs" />
      <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold">Audit Log</h1>
          <p className="mt-1 text-slate-600">Riwayat aktivitas pengguna ({total} total).</p>
        </div>
        <Link href="/admin" className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:border-slate-300">
          ← Admin Panel
        </Link>
      </div>

      {/* Filters */}
      <div className="mb-6 flex flex-wrap gap-3">
        <select value={actionFilter} onChange={(e) => { setActionFilter(e.target.value); setPage(1); }}
          className="rounded-2xl border border-slate-200 px-4 py-2.5 text-sm bg-white min-w-[180px]">
          <option value="">Semua Aksi</option>
          {Object.entries(ACTION_LABELS).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
        <select value={entityFilter} onChange={(e) => { setEntityFilter(e.target.value); setPage(1); }}
          className="rounded-2xl border border-slate-200 px-4 py-2.5 text-sm bg-white">
          <option value="">Semua Entitas</option>
          <option value="user">User</option>
          <option value="kyc_document">KYC</option>
          <option value="group">Group</option>
          <option value="group_member">Member</option>
          <option value="invoice">Invoice</option>
          <option value="lottery_result">Undian</option>
          <option value="withdrawal">Withdrawal</option>
        </select>
      </div>

      {error && <div className="mb-6 rounded-2xl bg-red-50 px-5 py-4 text-sm text-red-700">{error}</div>}

      {loading ? (
        <ListSkeleton rows={5} />
      ) : logs.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-600">
          Belum ada log untuk filter ini.
        </div>
      ) : (
        <div className="space-y-3">
          {logs.map((log) => (
            <div key={log.id} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <span className={`rounded-full px-3 py-1 text-[11px] font-semibold ${actionColor(log.action)}`}>
                    {ACTION_LABELS[log.action] || log.action}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-slate-900">{log.user_name || log.user_email || `User #${log.user_id}`}</p>
                    <p className="text-xs text-slate-400">{log.entity_type} #{log.entity_id}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-400">{new Date(log.created_at).toLocaleString()}</span>
                  {log.metadata && Object.keys(log.metadata).length > 0 && (
                    <button
                      onClick={() => setExpandedId(expandedId === log.id ? null : log.id)}
                      className="text-xs font-medium text-slate-500 hover:text-slate-900"
                    >
                      {expandedId === log.id ? 'Sembunyikan' : 'Detail'}
                    </button>
                  )}
                </div>
              </div>
              {expandedId === log.id && log.metadata && (
                <pre className="mt-3 rounded-2xl bg-slate-50 p-4 text-xs text-slate-600 overflow-x-auto">
                  {JSON.stringify(log.metadata, null, 2)}
                </pre>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            onClick={() => setPage(Math.max(1, page - 1))}
            disabled={page <= 1}
            className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
          >
            ← Sebelumnya
          </button>
          <span className="text-sm text-slate-600">
            Halaman {page} dari {totalPages}
          </span>
          <button
            onClick={() => setPage(Math.min(totalPages, page + 1))}
            disabled={page >= totalPages}
            className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
          >
            Selanjutnya →
          </button>
        </div>
      )}
    </div>
    </>
  );
}
