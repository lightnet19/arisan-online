import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { apiGet } from '../utils/api';
import SEOHead from '../components/SEOHead';

interface LotteryResultItem {
  id: number;
  group_id: number;
  group_name: string;
  period_number: number;
  winner_user_id: number;
  prize_detail: string;
  drawn_at: string;
  winner: { id: number; name: string; email: string };
}

const LotteryHistoryPage = () => {
  const router = useRouter();
  const [results, setResults] = useState<LotteryResultItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadResults() {
      try {
        const data = await apiGet<{ results: LotteryResultItem[] }>('/api/groups/my/lottery-results');
        setResults(data.results || []);
      } catch (err: any) {
        setError(err.message || 'Gagal memuat hasil undian.');
      }
      setLoading(false);
    }
    loadResults();
  }, []);

  if (loading) return <div className="flex min-h-[60vh] items-center justify-center"><p className="text-slate-500">Memuat hasil undian...</p></div>;
  if (error) return <div className="flex min-h-[60vh] items-center justify-center"><p className="text-red-600">{error}</p></div>;

  return (
    <>
      <SEOHead title="Riwayat Undian" description="Lihat riwayat hasil undian provably fair dari semua grup arisan Anda." path="/lottery-history" />
      <div className="mx-auto max-w-5xl px-6 py-10">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold">Riwayat Undian</h1>
          <p className="mt-1 text-slate-600">Hasil undian dari semua grup Anda.</p>
        </div>
        <Link href="/dashboard" className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:border-slate-300">
          ← Dashboard
        </Link>
      </div>

      {results.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-600">
          Belum ada hasil undian.
        </div>
      ) : (
        <div className="grid gap-4">
          {results.map((r) => (
            <div key={r.id} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-slate-300">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900">{r.group_name}</h2>
                  <p className="mt-1 text-sm text-slate-500">Periode {r.period_number}</p>
                </div>
                <Link href={`/groups/${r.group_id}`} className="rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800">
                  Lihat Grup
                </Link>
              </div>
              <div className="mt-4 rounded-2xl bg-emerald-50 p-4">
                <p className="text-sm font-medium text-emerald-700">🏆 Pemenang: {r.winner.name}</p>
                <p className="mt-1 text-xs text-emerald-600">{r.winner.email}</p>
              </div>
              <p className="mt-3 text-sm text-slate-500">{r.prize_detail}</p>
              <p className="mt-2 text-xs text-slate-400">Undian: {new Date(r.drawn_at).toLocaleString()}</p>
            </div>
          ))}
        </div>
      )}
    </div>
    </>
  );
};

export default LotteryHistoryPage;
