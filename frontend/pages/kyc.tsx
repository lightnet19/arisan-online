import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { apiGet, apiPost, apiUpload, API_BASE } from '../utils/api';
import SEOHead from '../components/SEOHead';

interface KycData {
  kyc_status: string;
  bank_account: string | null;
  bank_name: string | null;
  account_holder: string | null;
  ktp_url: string | null;
  selfie_url: string | null;
}

const KycPage = () => {
  const [ktpUrl, setKtpUrl] = useState('');
  const [selfieUrl, setSelfieUrl] = useState('');
  const [bankAccount, setBankAccount] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountHolder, setAccountHolder] = useState('');
  const [status, setStatus] = useState('Loading...');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState<'ktp' | 'selfie' | null>(null);
  const [kycData, setKycData] = useState<KycData | null>(null);

  useEffect(() => {
    async function loadKyc() {
      try {
        const data = await apiGet<KycData>('/api/kyc');
        setStatus(data.kyc_status);
        setKycData(data);
        if (data.ktp_url) setKtpUrl(data.ktp_url);
        if (data.selfie_url) setSelfieUrl(data.selfie_url);
        if (data.bank_account) setBankAccount(data.bank_account);
        if (data.bank_name) setBankName(data.bank_name);
        if (data.account_holder) setAccountHolder(data.account_holder);
      } catch {
        setStatus('Gagal memuat status KYC');
      }
    }
    loadKyc();
  }, []);

  async function handleFileUpload(field: 'ktp' | 'selfie', file: File) {
    setUploading(field);

    const formData = new FormData();
    formData.append(field, file);

    try {
      const data = await apiUpload<{ ktpUrl?: string; selfieUrl?: string }>('/api/kyc/upload', formData);
      if (field === 'ktp' && data.ktpUrl) setKtpUrl(data.ktpUrl);
      if (field === 'selfie' && data.selfieUrl) setSelfieUrl(data.selfieUrl);
    } catch {
      // ignore
    } finally {
      setUploading(null);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    setLoading(true);

    try {
      await apiPost('/api/kyc', { ktpUrl, selfieUrl, bankAccount, bankName, accountHolder });
      setMessage('KYC berhasil diajukan. Status: pending');
      setStatus('pending');
    } catch (err: any) {
      setMessage(err.message || 'Gagal mengirim KYC');
    }

    setLoading(false);
  }

  const statusBadge = (s: string) => {
    const styles: Record<string, string> = {
      approved: 'bg-emerald-100 text-emerald-700',
      pending: 'bg-amber-100 text-amber-800',
      rejected: 'bg-red-100 text-red-700',
    };
    return (
      <span className={`rounded-full px-3 py-1 text-sm font-semibold ${styles[s] || 'bg-slate-100 text-slate-700'}`}>
        {s.toUpperCase()}
      </span>
    );
  };

  return (
    <>
      <SEOHead title="Verifikasi KYC" description="Lengkapi verifikasi identitas KYC untuk dapat mengikuti arisan." path="/kyc" />
      <div className="mx-auto max-w-3xl px-6 py-10">
      <div className="rounded-3xl bg-white p-8 shadow-lg ring-1 ring-slate-200">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-semibold">Verifikasi KYC</h1>
              <p className="mt-2 text-slate-600">Lengkapi dokumen dan data bank untuk verifikasi akun Anda.</p>
            </div>
            {status !== 'Loading...' && <div>{statusBadge(status)}</div>}
          </div>

          {/* Status info */}
          {status === 'approved' && (
            <div className="mt-6 rounded-3xl bg-emerald-50 p-6 text-sm text-emerald-800">
              <p className="font-semibold">✓ KYC Anda sudah disetujui.</p>
              <p className="mt-1">Anda dapat membuat grup dan bergabung dengan grup arisan.</p>
            </div>
          )}
          {status === 'pending' && (
            <div className="mt-6 rounded-3xl bg-amber-50 p-6 text-sm text-amber-800">
              <p className="font-semibold">⌛ KYC Anda sedang ditinjau.</p>
              <p className="mt-1">Super Admin akan memverifikasi dokumen Anda. Silakan cek kembali nanti.</p>
            </div>
          )}
          {status === 'rejected' && (
            <div className="mt-6 rounded-3xl bg-red-50 p-6 text-sm text-red-800">
              <p className="font-semibold">✕ KYC Anda ditolak.</p>
              <p className="mt-1">Silakan ajukan ulang dengan dokumen yang benar.</p>
            </div>
          )}
        </div>

        {/* KYC Form - only show if not approved */}
        {status !== 'approved' && (
          <form className="space-y-6" onSubmit={handleSubmit}>
            {/* Dokumen */}
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Dokumen Identitas</h2>
              <p className="mb-4 text-sm text-slate-500">Upload foto KTP dan selfie Anda (jpg/png, max 5MB).</p>

              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700">Foto KTP</label>
                  <div className="mt-2">
                    <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center transition hover:border-slate-400 hover:bg-slate-100">
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.pdf"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleFileUpload('ktp', file);
                        }}
                      />
                      {uploading === 'ktp' ? (
                        <p className="text-sm text-slate-500">Mengupload...</p>
                      ) : ktpUrl ? (
                        <p className="text-sm text-emerald-600">✓ KTP sudah diupload</p>
                      ) : (
                        <>
                          <svg className="mb-2 h-8 w-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          <p className="text-sm text-slate-500">Klik untuk upload KTP</p>
                        </>
                      )}
                    </label>
                  </div>
                  {ktpUrl && (
                    <div className="mt-2 overflow-hidden rounded-xl border border-slate-200">
                      <div className="relative h-32 w-full">
                        <Image src={`${API_BASE}${ktpUrl}`} alt="KTP Preview" fill className="object-cover" sizes="(max-width: 768px) 100vw, 300px" />
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">Foto Selfie + KTP</label>
                  <div className="mt-2">
                    <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center transition hover:border-slate-400 hover:bg-slate-100">
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.pdf"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleFileUpload('selfie', file);
                        }}
                      />
                      {uploading === 'selfie' ? (
                        <p className="text-sm text-slate-500">Mengupload...</p>
                      ) : selfieUrl ? (
                        <p className="text-sm text-emerald-600">✓ Selfie sudah diupload</p>
                      ) : (
                        <>
                          <svg className="mb-2 h-8 w-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          <p className="text-sm text-slate-500">Klik untuk upload selfie</p>
                        </>
                      )}
                    </label>
                  </div>
                  {selfieUrl && (
                    <div className="mt-2 overflow-hidden rounded-xl border border-slate-200">
                      <div className="relative h-32 w-full">
                        <Image src={`${API_BASE}${selfieUrl}`} alt="Selfie Preview" fill className="object-cover" sizes="(max-width: 768px) 100vw, 300px" />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Data Bank */}
            <div className="border-t border-slate-100 pt-6">
              <h2 className="text-lg font-semibold text-slate-900">Data Rekening Bank</h2>
              <p className="mb-4 text-sm text-slate-500">Untuk pencairan dana arisan.</p>

              <div className="grid gap-6 md:grid-cols-3">
                <div>
                  <label htmlFor="bankName" className="block text-sm font-medium text-slate-700">Nama Bank</label>
                  <select
                    id="bankName"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 focus:border-slate-500 focus:outline-none"
                    required
                  >
                    <option value="">Pilih Bank</option>
                    <option value="BCA">BCA</option>
                    <option value="BNI">BNI</option>
                    <option value="BRI">BRI</option>
                    <option value="Mandiri">Mandiri</option>
                    <option value="CIMB Niaga">CIMB Niaga</option>
                    <option value="BSI">BSI</option>
                    <option value="BTN">BTN</option>
                    <option value="Danamon">Danamon</option>
                    <option value="Permata">Permata</option>
                    <option value="Maybank">Maybank</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="bankAccount" className="block text-sm font-medium text-slate-700">Nomor Rekening</label>
                  <input
                    id="bankAccount"
                    type="text"
                    value={bankAccount}
                    onChange={(e) => setBankAccount(e.target.value)}
                    className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 focus:border-slate-500 focus:outline-none"
                    placeholder="1234567890"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="accountHolder" className="block text-sm font-medium text-slate-700">Nama Pemilik Rekening</label>
                  <input
                    id="accountHolder"
                    type="text"
                    value={accountHolder}
                    onChange={(e) => setAccountHolder(e.target.value)}
                    className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 focus:border-slate-500 focus:outline-none"
                    placeholder="Sesuai KTP"
                    required
                  />
                </div>
              </div>
            </div>

            {message && (
              <div className={`rounded-2xl px-5 py-4 text-sm ${message.includes('berhasil') ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'}`}>
                {message}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl bg-slate-900 px-4 py-3.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Mengirim...' : 'Ajukan KYC'}
            </button>
          </form>
        )}

        <div className="mt-6 text-center">
          <Link href="/dashboard" className="text-sm font-medium text-slate-500 hover:text-slate-900">
            ← Kembali ke Dashboard
          </Link>
        </div>
      </div>
    </div>
    </>
  );
};

export default KycPage;
