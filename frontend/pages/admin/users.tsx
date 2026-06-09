import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ListSkeleton } from '../../components/Skeleton';
import { apiGet } from '../../utils/api';
import SEOHead from '../../components/SEOHead';

interface UserItem {
  id: number;
  name: string;
  email: string;
  role: string;
  kyc_status: string;
  bank_account: string | null;
  bank_name: string | null;
  created_at: string;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [kycFilter, setKycFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const totalPages = Math.ceil(total / limit);

  const loadUsers = async () => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('limit', String(limit));
    if (search) params.set('search', search);
    if (roleFilter) params.set('role', roleFilter);
    if (kycFilter) params.set('kyc_status', kycFilter);

    try {
      const data = await apiGet<{ users: UserItem[]; total: number }>(`/api/admin/users?${params}`);
      setUsers(data.users || []);
      setTotal(data.total || 0);
    } catch (err: any) {
      setError(err.message || 'Gagal memuat users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [page, roleFilter, kycFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput);
  };

  const kycBadge = (status: string) => {
    const styles: Record<string, string> = {
      approved: 'bg-emerald-100 text-emerald-700',
      pending: 'bg-amber-100 text-amber-800',
      rejected: 'bg-red-100 text-red-700',
    };
    return (
      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${styles[status] || 'bg-slate-100 text-slate-700'}`}>
        {status.toUpperCase()}
      </span>
    );
  };

  return (
    <>
      <SEOHead title="Admin — Pengguna" description="Daftar semua pengguna Arisan Digital." path="/admin/users" />
      <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold">Daftar Pengguna</h1>
          <p className="mt-1 text-slate-600">Total {total} pengguna terdaftar.</p>
        </div>
        <Link href="/admin" className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:border-slate-300">
          ← Admin Panel
        </Link>
      </div>

      {/* Filters */}
      <div className="mb-6 flex flex-wrap gap-3">
        <form onSubmit={handleSearch} className="flex gap-2">
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Cari nama atau email..."
            className="rounded-2xl border border-slate-200 px-4 py-2.5 text-sm focus:border-slate-500 focus:outline-none w-56"
          />
          <button type="submit" className="rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800">
            Cari
          </button>
        </form>
        <select value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}
          className="rounded-2xl border border-slate-200 px-4 py-2.5 text-sm bg-white">
          <option value="">Semua Role</option>
          <option value="member">Member</option>
          <option value="super_admin">Super Admin</option>
        </select>
        <select value={kycFilter} onChange={(e) => { setKycFilter(e.target.value); setPage(1); }}
          className="rounded-2xl border border-slate-200 px-4 py-2.5 text-sm bg-white">
          <option value="">Semua KYC</option>
          <option value="approved">Approved</option>
          <option value="pending">Pending</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {error && <div className="mb-6 rounded-2xl bg-red-50 px-5 py-4 text-sm text-red-700">{error}</div>}

      {loading ? (
        <ListSkeleton rows={5} />
      ) : users.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-600">
          Tidak ada pengguna ditemukan.
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-6 py-4 font-semibold text-slate-700">Nama</th>
                <th className="px-6 py-4 font-semibold text-slate-700">Email</th>
                <th className="px-6 py-4 font-semibold text-slate-700">Role</th>
                <th className="px-6 py-4 font-semibold text-slate-700">KYC</th>
                <th className="px-6 py-4 font-semibold text-slate-700">Bank</th>
                <th className="px-6 py-4 font-semibold text-slate-700">Bergabung</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="px-6 py-4 font-medium text-slate-900">{u.name}</td>
                  <td className="px-6 py-4 text-slate-600">{u.email}</td>
                  <td className="px-6 py-4">
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${u.role === 'super_admin' ? 'bg-purple-100 text-purple-700' : 'bg-slate-100 text-slate-600'}`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="px-6 py-4">{kycBadge(u.kyc_status)}</td>
                  <td className="px-6 py-4 text-xs text-slate-500">{u.bank_name ? `${u.bank_name} - ${u.bank_account?.slice(-4)}` : '-'}</td>
                  <td className="px-6 py-4 text-xs text-slate-500">{new Date(u.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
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
