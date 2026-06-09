/**
 * LotteryVerification — client-side SHA-256 verification component.
 * Dynamically imported to avoid loading Web Crypto API code until needed.
 */
import { useState } from 'react';

interface LotteryVerificationProps {
  result: {
    server_seed_hash?: string;
    seedInfo?: {
      server_seed_hash: string;
      server_seed: string;
      client_seed: string;
      nonce: number;
      eligible_count: number;
    };
  };
}

export default function LotteryVerification({ result }: LotteryVerificationProps) {
  const [verifySeed, setVerifySeed] = useState(result.seedInfo?.server_seed || '');
  const [verifyClientSeed, setVerifyClientSeed] = useState(result.seedInfo?.client_seed || '');
  const [verifyNonce, setVerifyNonce] = useState(String(result.seedInfo?.nonce || ''));
  const [verifyResult, setVerifyResult] = useState<boolean | null>(null);

  const handleVerify = async () => {
    if (!verifySeed || !verifyClientSeed || !verifyNonce) {
      setVerifyResult(null);
      return;
    }
    const msg = `${verifySeed}${verifyClientSeed}${verifyNonce}`;
    const encoder = new TextEncoder();
    const data = encoder.encode(msg);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');

    const expectedHash = result.seedInfo?.server_seed_hash || result.server_seed_hash || '';
    setVerifyResult(hashHex === expectedHash);
  };

  return (
    <div className="rounded-3xl bg-white p-8 shadow-lg ring-1 ring-slate-200">
      <h3 className="text-lg font-semibold">✅ Verifikasi Mandiri</h3>
      <p className="mt-1 text-sm text-slate-500">
        Masukkan seed data untuk verifikasi bahwa pemenang adalah hasil hash yang valid.
      </p>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div>
          <label className="block text-xs font-medium text-slate-700">Server Seed</label>
          <input
            value={verifySeed}
            onChange={(e) => setVerifySeed(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700">Client Seed</label>
          <input
            value={verifyClientSeed}
            onChange={(e) => setVerifyClientSeed(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700">Nonce</label>
          <input
            value={verifyNonce}
            onChange={(e) => setVerifyNonce(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
          />
        </div>
      </div>
      <button
        onClick={handleVerify}
        className="mt-4 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800"
      >
        Verifikasi
      </button>
      {verifyResult !== null && (
        <div className={`mt-4 rounded-2xl px-5 py-4 text-sm ${verifyResult ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'}`}>
          {verifyResult
            ? '✅ Verifikasi berhasil! Hash cocok. Undian ini FAIR.'
            : '❌ Hash tidak cocok. Periksa kembali data seed yang dimasukkan.'}
        </div>
      )}
    </div>
  );
}
