import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { apiGet, apiPost } from '../../../utils/api';
import SEOHead from '../../../components/SEOHead';

// Dynamic import — Web Crypto API SHA-256 is heavy, only load when needed
const LotteryVerification = dynamic(() => import('../../../components/LotteryVerification'), {
  ssr: false,
  loading: () => <div className="h-48 animate-pulse rounded-3xl bg-white p-8 shadow-lg ring-1 ring-slate-200" />,
});

interface EligibleMember {
  id: number;
  name: string;
  email: string;
}

interface LotteryResult {
  id: number;
  group_id: number;
  period_number: number;
  winner_user_id: number;
  prize_detail: string;
  server_seed_hash: string;
  client_seed: string;
  server_seed: string;
  nonce: number;
  drawn_at: string;
  winner: { id: number; name: string; email: string };
  seedInfo?: {
    server_seed_hash: string;
    client_seed: string;
    server_seed: string;
    nonce: number;
    eligible_count: number;
  };
}

const LotteryPage = () => {
  const router = useRouter();
  const { id } = router.query;
  const [group, setGroup] = useState<any>(null);
  const [periodNumber, setPeriodNumber] = useState('');
  const [clientSeed, setClientSeed] = useState('');
  const [prizeDetail, setPrizeDetail] = useState('');
  const [eligibleMembers, setEligibleMembers] = useState<EligibleMember[]>([]);
  const [loadingEligible, setLoadingEligible] = useState(false);
  const [result, setResult] = useState<LotteryResult | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [animatingIndex, setAnimatingIndex] = useState(-1);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    async function loadGroup() {
      try {
        const data = await apiGet<any>(`/api/groups/${id}`);
        setGroup(data);
      } catch { /* ignore */ }
    }
    loadGroup();
  }, [id]);

  const handleFetchEligible = async () => {
    if (!periodNumber) {
      setError('Masukkan nomor periode terlebih dahulu.');
      return;
    }
    setError('');
    setResult(null);
    setLoadingEligible(true);

    try {
      const data = await apiGet<{ members: EligibleMember[] }>(`/api/groups/${id}/eligible-members/${periodNumber}`);
      setEligibleMembers(data.members || []);
      if (data.members.length < 2) {
        setError('Minimal 2 anggota yang sudah membayar untuk melakukan undian.');
      }
    } catch (err: any) {
      setError(err.message || 'Gagal memuat anggota eligible');
    } finally {
      setLoadingEligible(false);
    }
  };

  const handleDraw = async () => {
    if (!periodNumber || eligibleMembers.length < 2) {
      setError('Periode tidak valid atau anggota eligible kurang dari 2.');
      return;
    }
    setError('');
    setDrawing(true);
    setResult(null);

    // Run animation for 2 seconds
    let animFrame = 0;
    const animInterval = setInterval(() => {
      setAnimatingIndex(Math.floor(Math.random() * eligibleMembers.length));
      animFrame++;
      if (animFrame >= 20) {
        clearInterval(animInterval);
      }
    }, 100);

    const resolvedClientSeed = clientSeed.trim() || '';

    try {
      const resultData = await apiPost<LotteryResult>(`/api/groups/${id}/draw`, {
        periodNumber: Number(periodNumber),
        prizeDetail: prizeDetail.trim() || `Hadiah periode ${periodNumber}`,
        clientSeed: resolvedClientSeed || undefined,
      });
      // Stop animation at the actual winner
      clearInterval(animInterval);
      setTimeout(() => {
        const winnerIndex = eligibleMembers.findIndex((m) => m.id === resultData.winner_user_id);
        setAnimatingIndex(winnerIndex);
        setResult(resultData);
        setDrawing(false);
      }, 500);
    } catch (err: any) {
      clearInterval(animInterval);
      setAnimatingIndex(-1);
      setError(err.message || 'Gagal melakukan undian');
      setDrawing(false);
    }
  };

  if (!group) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-slate-500">Memuat grup...</div>
      </div>
    );
  }

  return (
    <>
      <SEOHead title={group?.name ? `Undian — ${group.name}` : 'Undian'} description="Lakukan undian provably fair untuk grup arisan Anda." />
      <div className="mx-auto max-w-4xl px-6 py-10">
      <div className="mb-6">
        <Link href={`/groups/${id}`} className="text-sm font-medium text-slate-500 hover:text-slate-900">
          ← Kembali ke {group.name}
        </Link>
      </div>

      <div className="rounded-3xl bg-white p-8 shadow-lg ring-1 ring-slate-200">
        <h1 className="text-3xl font-semibold">Undian — {group.name}</h1>
        <p className="mt-2 text-slate-600">
          Lakukan pengundian provably fair untuk periode tertentu. Hanya anggota yang sudah membayar yang eligible.
        </p>
      </div>

      {/* Step 1: Configure Draw */}
      {!result && (
        <div className="mt-6 rounded-3xl bg-white p-8 shadow-lg ring-1 ring-slate-200">
          <h2 className="text-xl font-semibold">Konfigurasi Undian</h2>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="periodNumber" className="block text-sm font-medium text-slate-700">
                Nomor Periode
              </label>
              <input
                id="periodNumber"
                type="number"
                min="1"
                value={periodNumber}
                onChange={(e) => setPeriodNumber(e.target.value)}
                className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 focus:border-slate-500 focus:outline-none"
                placeholder="1"
              />
            </div>
            <div>
              <label htmlFor="clientSeed" className="block text-sm font-medium text-slate-700">
                Client Seed (opsional)
              </label>
              <input
                id="clientSeed"
                type="text"
                value={clientSeed}
                onChange={(e) => setClientSeed(e.target.value)}
                className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 focus:border-slate-500 focus:outline-none"
                placeholder="Auto-generate jika kosong"
              />
            </div>
            <div>
              <label htmlFor="prizeDetail" className="block text-sm font-medium text-slate-700">
                Deskripsi Hadiah (opsional)
              </label>
              <input
                id="prizeDetail"
                type="text"
                value={prizeDetail}
                onChange={(e) => setPrizeDetail(e.target.value)}
                className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 focus:border-slate-500 focus:outline-none"
                placeholder={`Hadiah periode ${periodNumber || 'N'}`}
              />
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              onClick={handleFetchEligible}
              disabled={loadingEligible || !periodNumber}
              className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:border-slate-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loadingEligible ? 'Memuat...' : 'Cek Anggota Eligible'}
            </button>
          </div>

          {eligibleMembers.length > 0 && (
            <div className="mt-6">
              <h3 className="text-lg font-semibold text-emerald-700">
                Anggota Eligible ({eligibleMembers.length})
              </h3>
              <p className="mt-1 text-sm text-slate-500">Anggota yang sudah membayar invoice periode ini.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {eligibleMembers.map((m, idx) => (
                  <span
                    key={m.id}
                    className={`rounded-full px-3 py-1.5 text-sm font-medium transition-all duration-200 ${
                      animatingIndex === idx
                        ? 'bg-amber-400 text-amber-900 ring-2 ring-amber-500 scale-110'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {m.name}
                  </span>
                ))}
              </div>

              <button
                onClick={handleDraw}
                disabled={drawing || eligibleMembers.length < 2}
                className="mt-6 w-full rounded-2xl bg-emerald-600 px-6 py-4 text-lg font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {drawing ? 'Mengocok...' : '🎲 Mulai Undian'}
              </button>
            </div>
          )}

          {error && (
            <div className="mt-4 rounded-2xl bg-red-50 px-5 py-4 text-sm text-red-700">{error}</div>
          )}
        </div>
      )}

      {/* Step 2: Result */}
      {result && (
        <div className="mt-6 space-y-6">
          {/* Winner Announcement */}
          <div className="rounded-3xl bg-gradient-to-br from-emerald-50 to-emerald-100 p-8 shadow-lg ring-1 ring-emerald-200 text-center">
            <p className="text-sm font-medium text-emerald-600">🎉 Pemenang Undian Periode {result.period_number}</p>
            <p className="mt-4 text-3xl font-bold text-emerald-900">{result.winner.name}</p>
            <p className="mt-2 text-emerald-700">{result.winner.email}</p>
            <p className="mt-4 text-lg text-emerald-800">{result.prize_detail}</p>
            <p className="mt-2 text-xs text-emerald-500">Undian pada: {new Date(result.drawn_at).toLocaleString()}</p>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href={`/groups/${id}`}
                className="rounded-2xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Ajukan Pencairan
              </Link>
              <button
                onClick={() => {
                  setResult(null);
                  setEligibleMembers([]);
                  setPeriodNumber('');
                  setClientSeed('');
                  setPrizeDetail('');
                  setAnimatingIndex(-1);
                }}
                className="rounded-2xl border border-emerald-200 bg-white px-6 py-3 text-sm font-semibold text-emerald-800 hover:border-emerald-300"
              >
                Undian Baru
              </button>
            </div>
          </div>

          {/* Seed Info */}
          <div className="rounded-3xl bg-white p-8 shadow-lg ring-1 ring-slate-200">
            <h3 className="text-lg font-semibold">🔐 Data Provably Fair</h3>
            <p className="mt-1 text-sm text-slate-500">
              Data ini memungkinkan siapa pun memverifikasi bahwa undian berjalan fair.
            </p>
            <div className="mt-6 space-y-3 text-sm font-mono">
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Server Seed Hash (commitment)</p>
                <p className="mt-1 break-all text-slate-900">{result.server_seed_hash}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Client Seed</p>
                <p className="mt-1 break-all text-slate-900">{result.client_seed || '(auto-generated)'}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Server Seed (revealed)</p>
                <p className="mt-1 break-all text-slate-900">{result.server_seed}</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs text-slate-500">Nonce</p>
                  <p className="mt-1 text-lg font-semibold text-slate-900">{result.nonce}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs text-slate-500">Jumlah Eligible</p>
                  <p className="mt-1 text-lg font-semibold text-slate-900">{result.seedInfo?.eligible_count || eligibleMembers.length}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs text-slate-500">Index Pemenang</p>
                  <p className="mt-1 text-lg font-semibold text-slate-900">
                    {eligibleMembers.findIndex((m) => m.id === result.winner_user_id)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Verification — dynamically imported */}
          <LotteryVerification result={result} />
        </div>
      )}

      <div className="mt-6 text-center">
        <Link href={`/groups/${id}`} className="text-sm font-medium text-slate-500 hover:text-slate-900">
          ← Kembali ke detail grup
        </Link>
      </div>
    </div>
    </>
  );
};

export default LotteryPage;
