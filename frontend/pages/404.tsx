import Link from 'next/link';
import SEOHead from '../components/SEOHead';

export default function Custom404() {
  return (
    <>
      <SEOHead title="Halaman Tidak Ditemukan" description="Halaman yang Anda cari tidak tersedia." noIndex />
      <div className="flex min-h-[80vh] flex-col items-center justify-center gap-6 px-6 text-center">
      <p className="text-6xl">🔍</p>
      <h1 className="text-3xl font-semibold text-slate-900">Halaman Tidak Ditemukan</h1>
      <p className="max-w-md text-slate-600">
        Halaman yang Anda cari tidak tersedia atau telah dipindahkan.
      </p>
      <div className="flex gap-3">
        <Link href="/dashboard" className="rounded-2xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800">
          Dashboard
        </Link>
        <Link href="/" className="rounded-2xl border border-slate-200 px-6 py-3 text-sm font-semibold text-slate-700 hover:border-slate-300">
          Beranda
        </Link>
      </div>
    </div>
    </>
  );
}
