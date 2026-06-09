import { useRouter } from 'next/router';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { DetailSkeleton } from '../../components/Skeleton';
import ConfirmModal from '../../components/ConfirmModal';
import { apiGet, apiPost, getToken } from '../../utils/api';
import SEOHead from '../../components/SEOHead';
import { useToast } from '../../components/Toast';

interface Group {
  id: number;
  name: string;
  type: string;
  cycle: string;
  base_amount: string;
  max_members: number;
  invite_code: string;
  status: string;
  leader_id: number;
}

interface Member {
  id: number;
  name: string;
  email: string;
  joined_at: string;
  status: string;
}

interface Invoice {
  id: number;
  period_number: number;
  total_amount: string;
  status: string;
  payment_url?: string;
  due_date?: string;
}

interface LotteryResult {
  id: number;
  period_number: number;
  prize_detail: string;
  drawn_at: string;
  winner: {
    id: number;
    name: string;
    email: string;
  };
}

interface Withdrawal {
  id: number;
  lottery_result_id: number;
  amount: number;
  status: string;
  winner_name: string;
  winner_email: string;
  approved_by_name?: string;
  disbursed_at?: string;
  created_at: string;
}

function parseJwt(token: string) {
  try {
    const payload = token.split('.')[1];
    const decoded = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(decodeURIComponent(decoded.split('').map((c) => `%${('00' + c.charCodeAt(0).toString(16)).slice(-2)}`).join('')));
  } catch {
    return null;
  }
}

const GroupDetailPage = () => {
  const router = useRouter();
  const { id } = router.query;
  const [group, setGroup] = useState<Group | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [lotteryResults, setLotteryResults] = useState<LotteryResult[]>([]);
  const [groupWithdrawals, setGroupWithdrawals] = useState<Withdrawal[]>([]);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [error, setError] = useState('');
  const [loadingInvoices, setLoadingInvoices] = useState(false);
  const [loadingLottery, setLoadingLottery] = useState(false);
  const [refreshingInvoiceId, setRefreshingInvoiceId] = useState<number | null>(null);
  const [refreshMessage, setRefreshMessage] = useState('');
  // Withdrawal modal state
  const [showWithdrawalModal, setShowWithdrawalModal] = useState(false);
  const [withdrawLotteryId, setWithdrawLotteryId] = useState<number | null>(null);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawLoading, setWithdrawLoading] = useState(false);
  const [withdrawError, setWithdrawError] = useState('');
  // Invoice modal state
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [invoicePeriodNumber, setInvoicePeriodNumber] = useState('');
  const [invoiceLoading, setInvoiceLoading] = useState(false);
  const [invoiceError, setInvoiceError] = useState('');
  // Batch invoice state
  const [batchInvoiceLoading, setBatchInvoiceLoading] = useState(false);
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [batchPeriodNumber, setBatchPeriodNumber] = useState('');
  const [batchError, setBatchError] = useState('');
  const { showToast } = useToast();

  const renderInvoiceStatus = (status: string) => {
    const normalized = status?.toLowerCase();
    if (normalized === 'paid') {
      return 'bg-emerald-100 text-emerald-700';
    }
    if (normalized === 'pending') {
      return 'bg-amber-100 text-amber-800';
    }
    if (normalized === 'expired' || normalized === 'failed') {
      return 'bg-red-100 text-red-700';
    }
    return 'bg-slate-100 text-slate-700';
  };

  const renderWithdrawalStatus = (status: string) => {
    const normalized = status?.toLowerCase();
    if (normalized === 'approved') {
      return 'bg-emerald-100 text-emerald-700';
    }
    if (normalized === 'pending') {
      return 'bg-amber-100 text-amber-800';
    }
    if (normalized === 'rejected') {
      return 'bg-red-100 text-red-700';
    }
    return 'bg-slate-100 text-slate-700';
  };

  const loadInvoices = useCallback(async (filter = 'all') => {
    if (!id) return;

    setLoadingInvoices(true);
    const query = filter !== 'all' ? `?status=${filter}` : '';

    try {
      const data = await apiGet<{ invoices: Invoice[] }>(`/api/payments/groups/${id}/invoices${query}`);
      setInvoices(data.invoices || []);
    } catch { /* ignore */ }
    setLoadingInvoices(false);
  }, [id]);

  const handleRefreshInvoice = useCallback(async (invoiceId: number) => {
    setRefreshingInvoiceId(invoiceId);
    setRefreshMessage('Menyegarkan status invoice...');

    try {
      const data = await apiPost<Invoice>(`/api/payments/invoices/${invoiceId}/refresh`);
      setInvoices((current) => current.map((item) => (item.id === invoiceId ? data : item)));
      setRefreshMessage('Status invoice diperbarui.');
    } catch (err: any) {
      showToast(err.message || 'Gagal menyegarkan status invoice.', 'error');
    } finally {
      setRefreshingInvoiceId(null);
      setTimeout(() => setRefreshMessage(''), 3000);
    }
  }, [showToast]);

  const loadLotteryResults = useCallback(async () => {
    if (!id) return;

    setLoadingLottery(true);
    try {
      const data = await apiGet<{ results: LotteryResult[] }>(`/api/groups/${id}/lottery-results`);
      setLotteryResults(data.results || []);
    } catch { /* ignore */ }
    setLoadingLottery(false);
  }, [id]);

  const openWithdrawalModal = (lotteryResultId: number) => {
    setWithdrawLotteryId(lotteryResultId);
    setWithdrawAmount('');
    setWithdrawError('');
    setShowWithdrawalModal(true);
  };

  const handleWithdrawSubmit = useCallback(async () => {
    if (!group || !withdrawLotteryId) return;
    setWithdrawLoading(true);
    setWithdrawError('');

    const amount = withdrawAmount.trim() ? Number(withdrawAmount) : undefined;
    if (amount !== undefined && (Number.isNaN(amount) || amount <= 0)) {
      setWithdrawError('Jumlah tidak valid.');
      setWithdrawLoading(false);
      return;
    }

    try {
      await apiPost(`/api/groups/${group.id}/withdrawals`, { lotteryResultId: withdrawLotteryId, amount });
      setShowWithdrawalModal(false);
      loadGroupWithdrawals();
    } catch (err: any) {
      setWithdrawError(err.message || 'Gagal mengajukan pencairan.');
    } finally {
      setWithdrawLoading(false);
    }
  }, [group, withdrawLotteryId, withdrawAmount]);

  const openInvoiceModal = () => setShowInvoiceModal(true);

  const openBatchModal = () => {
    setBatchPeriodNumber('');
    setBatchError('');
    setShowBatchModal(true);
  };

  const handleBatchInvoice = useCallback(async () => {
    if (!group) return;
    const periodNum = Number(batchPeriodNumber);
    if (!batchPeriodNumber || Number.isNaN(periodNum) || periodNum <= 0) {
      setBatchError('Nomor periode tidak valid.');
      return;
    }

    setBatchInvoiceLoading(true);
    setBatchError('');

    try {
      await apiPost(`/api/payments/groups/${group.id}/batch-invoices`, { periodNumber: periodNum });
      setShowBatchModal(false);
      loadInvoices(statusFilter);
    } catch (err: any) {
      setBatchError(err.message || 'Gagal membuat batch invoice');
    } finally {
      setBatchInvoiceLoading(false);
    }
  }, [group, batchPeriodNumber, statusFilter, loadInvoices]);

  const handleInvoiceSubmit = useCallback(async () => {
    if (!group) return;
    const periodNum = Number(invoicePeriodNumber);
    if (!invoicePeriodNumber || Number.isNaN(periodNum) || periodNum <= 0) {
      setInvoiceError('Nomor periode tidak valid.');
      return;
    }

    setInvoiceLoading(true);
    setInvoiceError('');

    try {
      await apiPost(`/api/payments/invoices`, { groupId: group.id, periodNumber: periodNum });
      setShowInvoiceModal(false);
      loadInvoices(statusFilter);
    } catch (err: any) {
      setInvoiceError(err.message || 'Gagal membuat invoice');
    } finally {
      setInvoiceLoading(false);
    }
  }, [group, invoicePeriodNumber, statusFilter, loadInvoices]);

  useEffect(() => {
    if (!id) return;
    const token = window.localStorage.getItem('arisan_token');
    if (!token) {
      setError('Anda belum login.');
      return;
    }

    const parsed = parseJwt(token);
    setCurrentUserId(parsed?.id || null);

    async function loadGroupData() {
      try {
        const groupData = await apiGet<any>(`/api/groups/${id}`);
        if (groupData.error) setError(groupData.error);
        else setGroup(groupData);
      } catch {
        setError('Gagal memuat detail grup.');
      }

      try {
        const membersData = await apiGet<{ members: Member[] }>(`/api/groups/${id}/members`);
        setMembers(membersData.members || []);
      } catch { /* ignore */ }

      loadInvoices(statusFilter);
      loadLotteryResults();
      loadGroupWithdrawals();
    }

    loadGroupData();
  }, [id]);

  const handlePay = (invoice: Invoice) => {
    if (invoice.payment_url) {
      window.open(invoice.payment_url, '_blank');
      return;
    }
    router.push(`/invoices/${invoice.id}`);
  };

  const loadGroupWithdrawals = useCallback(async () => {
    if (!id) return;

    try {
      const data = await apiGet<{ withdrawals: Withdrawal[] }>(`/api/groups/${id}/withdrawals`);
      setGroupWithdrawals(data.withdrawals || []);
    } catch { /* ignore */ }
  }, [id]);

  const isGroupLeader = group && currentUserId !== null && group.leader_id === currentUserId;

  if (error) return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6">
      <p className="text-4xl">⚠️</p>
      <p className="text-lg font-semibold text-slate-900">Grup tidak ditemukan</p>
      <p className="text-sm text-slate-500">{error}</p>
      <Link href="/dashboard" className="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white">
        Kembali ke Dashboard
      </Link>
    </div>
  );
  if (!group) return <DetailSkeleton />;

  return (
    <>
      <SEOHead title={group.name} description={`Detail grup ${group.name} — ${group.type === 'money' ? 'Arisan Uang' : 'Arisan Barang'} dengan iuran Rp ${Number(group.base_amount).toLocaleString()}.`} />
      <main className="min-h-screen bg-slate-50 px-6 py-16 text-slate-900">
      <div className="mx-auto max-w-5xl space-y-8">
        <div className="rounded-3xl bg-white p-10 shadow-lg">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <h1 className="text-3xl font-semibold">{group.name}</h1>
              <p className="mt-1 text-slate-600">{group.type === 'money' ? 'Arisan Uang' : 'Arisan Barang'} • {group.cycle}</p>
            </div>
            <div className="flex gap-2 text-sm">
              <span className="rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-600">Kode: {group.invite_code}</span>
              <span className="rounded-full bg-emerald-100 px-3 py-1 font-medium text-emerald-700">{group.status}</span>
            </div>
          </div>

          <div className="mt-8 grid gap-6 border-t border-slate-100 pt-8 sm:grid-cols-3">
            <div>
              <p className="text-sm font-medium text-slate-500">Iuran Per Periode</p>
              <p className="mt-1 text-xl font-semibold text-slate-900">Rp {Number(group.base_amount).toLocaleString()}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Anggota</p>
              <p className="mt-1 text-xl font-semibold text-slate-900">{members.length} / {group.max_members}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Total Terkumpul (Estimasi)</p>
              <p className="mt-1 text-xl font-semibold text-slate-900">Rp {(Number(group.base_amount) * members.length).toLocaleString()}</p>
            </div>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-3xl bg-slate-50 p-6">
              <p className="text-sm font-medium text-slate-500">Invoice total</p>
              <p className="mt-3 text-3xl font-semibold text-slate-900">{invoices.length}</p>
              <p className="mt-2 text-sm text-slate-500">{invoices.filter((invoice) => invoice.status === 'paid').length} paid, {invoices.filter((invoice) => invoice.status === 'pending').length} pending</p>
            </div>
            <div className="rounded-3xl bg-slate-50 p-6">
              <p className="text-sm font-medium text-slate-500">Permintaan pencairan</p>
              <p className="mt-3 text-3xl font-semibold text-slate-900">{groupWithdrawals.length}</p>
              <p className="mt-2 text-sm text-slate-500">{groupWithdrawals.filter((withdrawal) => withdrawal.status === 'pending').length} pending</p>
            </div>
          </div>
        </div>

        <div className="grid gap-8 md:grid-cols-3">
          <section className="md:col-span-2 space-y-6">
            <div className="rounded-3xl bg-white p-8 shadow-md">
              <h2 className="text-xl font-semibold">Daftar Anggota</h2>
              <div className="mt-6 divide-y divide-slate-100">
                {members.map((member) => (
                  <div key={member.id} className="flex items-center justify-between py-4">
                    <div>
                      <p className="font-medium text-slate-900">{member.name}</p>
                      <p className="text-xs text-slate-500">Bergabung: {new Date(member.joined_at).toLocaleDateString()}</p>
                    </div>
                    <span className="text-xs font-semibold text-slate-400">{member.status.toUpperCase()}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <aside className="space-y-6">
            <div className="rounded-3xl bg-white p-8 shadow-md">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-semibold">Tagihan</h3>
                  <p className="mt-1 text-sm text-slate-500">Buat atau lihat invoice pembayaran grup.</p>
                </div>
                <div className="flex gap-2">
                  {isGroupLeader && (
                    <button
                      onClick={openBatchModal}
                      disabled={batchInvoiceLoading}
                      className="rounded-full bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition disabled:opacity-60"
                    >
                      {batchInvoiceLoading ? 'Membuat...' : 'Invoice Semua'}
                    </button>
                  )}
                  <button
                    onClick={openInvoiceModal}
                    className="rounded-full bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition"
                  >
                    Buat Invoice
                  </button>
                </div>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-500">Total invoice</p>
                  <p className="mt-2 text-3xl font-semibold text-slate-900">{invoices.length}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-500">Pending</p>
                  <p className="mt-2 text-3xl font-semibold text-amber-800">{invoices.filter((invoice) => invoice.status === 'pending').length}</p>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <label className="text-sm font-medium text-slate-700">Filter status:</label>
                  <select
                    value={statusFilter}
                    onChange={(event) => {
                      const value = event.target.value;
                      setStatusFilter(value);
                      loadInvoices(value);
                    }}
                    className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-700 focus:outline-none"
                  >
                    <option value="all">Semua</option>
                    <option value="paid">Paid</option>
                    <option value="pending">Pending</option>
                    <option value="expired">Expired</option>
                    <option value="failed">Failed</option>
                  </select>
                </div>
              </div>
              <div className="mt-6 space-y-3">
                {refreshMessage && <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{refreshMessage}</p>}
                {loadingInvoices ? (
                  <p className="text-sm text-slate-500">Memuat tagihan...</p>
                ) : invoices.length === 0 ? (
                  <p className="text-sm text-slate-500">Belum ada invoice untuk grup ini.</p>
                ) : (
                  invoices.map((invoice) => (
                    <div key={invoice.id} className="rounded-2xl border border-slate-200 p-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="font-semibold text-slate-900">Periode {invoice.period_number}</p>
                          <p className="text-sm text-slate-500">Rp {Number(invoice.total_amount).toLocaleString()}</p>
                          {invoice.due_date && <p className="mt-1 text-xs text-slate-400">Jatuh tempo: {new Date(invoice.due_date).toLocaleDateString()}</p>}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {invoice.status !== 'paid' && (
                            <button
                              type="button"
                              onClick={() => handleRefreshInvoice(invoice.id)}
                              disabled={refreshingInvoiceId === invoice.id}
                              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {refreshingInvoiceId === invoice.id ? 'Menyegarkan...' : 'Refresh'}
                            </button>
                          )}
                          <button
                            onClick={() => handlePay(invoice)}
                            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition"
                          >
                            {invoice.status === 'paid' ? 'Lihat' : 'Bayar'}
                          </button>
                        </div>
                      </div>
                      <span className={`mt-3 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${renderInvoiceStatus(invoice.status)}`}>
                        {invoice.status.toUpperCase()}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-3xl bg-white p-8 shadow-md">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-semibold">Undian</h3>
                  <p className="mt-1 text-sm text-slate-500">Mulai undian dan lihat pemenang terakhir.</p>
                </div>
                <Link
                  href={`/groups/${id}/lottery`}
                  className="rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 transition inline-block"
                >
                  Mulai Undian
                </Link>
              </div>

              <div className="mt-6 space-y-3">
                {loadingLottery ? (
                  <p className="text-sm text-slate-500">Memuat hasil undian...</p>
                ) : lotteryResults.length === 0 ? (
                  <p className="text-sm text-slate-500">Belum ada undian yang dilakukan.</p>
                ) : (
                  lotteryResults.slice(0, 3).map((result) => {
                    const existingWithdrawal = groupWithdrawals.find((item) => item.lottery_result_id === result.id);
                    return (
                      <div key={result.id} className="rounded-2xl border border-slate-200 p-4">
                        <p className="text-sm text-slate-500">Periode {result.period_number}</p>
                        <p className="mt-1 font-semibold text-slate-900">Pemenang: {result.winner.name}</p>
                        <p className="mt-1 text-sm text-slate-500">Hadiah: {result.prize_detail}</p>
                        <p className="mt-2 text-xs text-slate-400">{new Date(result.drawn_at).toLocaleDateString()}</p>
                        {isGroupLeader && (
                          <div className="mt-4 flex flex-wrap gap-2">
                            {existingWithdrawal ? (
                              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                                Withdrawal {existingWithdrawal.status}
                              </span>
                            ) : (
                              <button
                                onClick={() => openWithdrawalModal(result.id)}
                                className="rounded-full bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                              >
                                Ajukan Pencairan
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <Link href="/dashboard" className="block text-center text-sm font-medium text-slate-600 hover:text-slate-900">
               Kembali ke Dashboard
            </Link>
            <div className="rounded-3xl bg-white p-8 shadow-md">
              <h3 className="text-lg font-semibold">Permintaan Pencairan</h3>
              <p className="mt-1 text-sm text-slate-500">Lihat status pencairan grup ini.</p>
              <div className="mt-6 space-y-4">
                {groupWithdrawals.length === 0 ? (
                  <p className="text-sm text-slate-500">Belum ada permintaan pencairan.</p>
                ) : (
                  groupWithdrawals.map((withdrawal) => (
                    <div key={withdrawal.id} className="rounded-2xl border border-slate-200 p-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="font-semibold text-slate-900">Permintaan #{withdrawal.id}</p>
                          <p className="text-sm text-slate-500">ID hasil undian: {withdrawal.lottery_result_id}</p>
                          <p className="mt-1 text-sm text-slate-500">Pemenang: {withdrawal.winner_name}</p>
                        </div>
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${renderWithdrawalStatus(withdrawal.status)}`}>
                          {withdrawal.status.toUpperCase()}
                        </span>
                      </div>
                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        <p className="text-sm text-slate-700">Jumlah: Rp {withdrawal.amount.toLocaleString()}</p>
                        <p className="text-sm text-slate-500">Diajukan: {new Date(withdrawal.created_at).toLocaleDateString()}</p>
                      </div>
                      {withdrawal.disbursed_at && (
                        <p className="mt-3 text-xs text-emerald-700">Dana dicairkan: {new Date(withdrawal.disbursed_at).toLocaleDateString()}</p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Invoice Modal */}
      {showInvoiceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl">
            <h3 className="text-xl font-semibold">Buat Invoice Baru</h3>
            <p className="mt-1 text-sm text-slate-500">Masukkan nomor periode untuk membuat invoice.</p>
            <div className="mt-6">
              <label htmlFor="invPeriod" className="block text-sm font-medium text-slate-700">Nomor Periode</label>
              <input
                id="invPeriod"
                type="number"
                min="1"
                value={invoicePeriodNumber}
                onChange={(e) => setInvoicePeriodNumber(e.target.value)}
                className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 focus:border-slate-500 focus:outline-none"
                placeholder="1"
              />
            </div>
            {invoiceError && <p className="mt-3 text-sm text-red-600">{invoiceError}</p>}
            <div className="mt-6 flex gap-3">
              <button
                onClick={handleInvoiceSubmit}
                disabled={invoiceLoading}
                className="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {invoiceLoading ? 'Membuat...' : 'Buat'}
              </button>
              <button
                onClick={() => { setShowInvoiceModal(false); setInvoiceError(''); }}
                className="rounded-2xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:border-slate-300"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Batch Invoice Modal */}
      {showBatchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl">
            <h3 className="text-xl font-semibold">Buat Invoice Semua Anggota</h3>
            <p className="mt-1 text-sm text-slate-500">
              Aksi ini akan membuat invoice untuk <strong>SEMUA</strong> anggota aktif grup ini.
            </p>
            <div className="mt-6">
              <label htmlFor="batchPeriod" className="block text-sm font-medium text-slate-700">Nomor Periode</label>
              <input
                id="batchPeriod"
                type="number"
                min="1"
                value={batchPeriodNumber}
                onChange={(e) => setBatchPeriodNumber(e.target.value)}
                className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 focus:border-slate-500 focus:outline-none"
                placeholder="1"
              />
            </div>
            {batchError && <p className="mt-3 text-sm text-red-600">{batchError}</p>}
            <div className="mt-6 flex gap-3">
              <button
                onClick={handleBatchInvoice}
                disabled={batchInvoiceLoading}
                className="rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {batchInvoiceLoading ? 'Membuat...' : 'Buat untuk Semua'}
              </button>
              <button
                onClick={() => { setShowBatchModal(false); setBatchError(''); }}
                className="rounded-2xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:border-slate-300"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Withdrawal Modal */}
      {showWithdrawalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl">
            <h3 className="text-xl font-semibold">Ajukan Pencairan</h3>
            <p className="mt-1 text-sm text-slate-500">
              Kosongkan jumlah untuk menggunakan total pembayaran periode ini.
            </p>
            <div className="mt-6">
              <label htmlFor="wdAmount" className="block text-sm font-medium text-slate-700">Jumlah Pencairan (Rp)</label>
              <input
                id="wdAmount"
                type="number"
                min="0"
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 focus:border-slate-500 focus:outline-none"
                placeholder="Kosongkan untuk default"
              />
            </div>
            {withdrawError && <p className="mt-3 text-sm text-red-600">{withdrawError}</p>}
            <div className="mt-6 flex gap-3">
              <button
                onClick={handleWithdrawSubmit}
                disabled={withdrawLoading}
                className="rounded-2xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {withdrawLoading ? 'Memproses...' : 'Ajukan'}
              </button>
              <button
                onClick={() => { setShowWithdrawalModal(false); setWithdrawError(''); }}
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

export default GroupDetailPage;
