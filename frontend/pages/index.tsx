import type { NextPage } from 'next';
import Link from 'next/link';
import SEOHead from '../components/SEOHead';

const Home: NextPage = () => {
  return (
    <>
      <SEOHead />
      <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Navbar */}
      <nav className="border-b border-slate-200 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <span className="text-lg font-bold tracking-tight">Arisan Digital</span>
          <div className="flex gap-3">
            <Link
              href="/login"
              className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
            >
              Masuk
            </Link>
            <Link
              href="/register"
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-700 hover:border-slate-300"
            >
              Daftar
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-6 py-20 text-center md:py-32">
        <h1 className="text-5xl font-bold tracking-tight md:text-6xl">
          Kelola Arisan{' '}
          <span className="bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent">
            Digital
          </span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-600">
          Platform manajemen arisan yang aman, transparan, dan modern. Kelola grup, pembayaran, undian, dan pencairan dana dalam satu tempat.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Link
            href="/register"
            className="rounded-2xl bg-slate-900 px-8 py-4 text-base font-semibold text-white shadow-lg transition hover:bg-slate-800 hover:shadow-xl"
          >
            Mulai Sekarang
          </Link>
          <Link
            href="/login"
            className="rounded-2xl border border-slate-200 bg-white px-8 py-4 text-base font-semibold text-slate-900 shadow-sm transition hover:border-slate-300 hover:shadow-md"
          >
            Masuk
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-slate-200 bg-white py-20">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="text-center text-3xl font-semibold">Kenapa Arisan Digital?</h2>
          <div className="mt-12 grid gap-8 md:grid-cols-3">
            <div className="rounded-3xl border border-slate-100 bg-slate-50 p-8 text-center transition hover:-translate-y-1 hover:shadow-md">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 text-white">
                <svg className="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              </div>
              <h3 className="mt-6 text-xl font-semibold">Manajemen Grup</h3>
              <p className="mt-3 text-sm text-slate-600">
                Buat grup arisan uang atau barang, undang anggota via kode, dan atur siklus mingguan/bulanan.
              </p>
            </div>

            <div className="rounded-3xl border border-slate-100 bg-slate-50 p-8 text-center transition hover:-translate-y-1 hover:shadow-md">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 text-white">
                <svg className="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                </svg>
              </div>
              <h3 className="mt-6 text-xl font-semibold">Pembayaran Terintegrasi</h3>
              <p className="mt-3 text-sm text-slate-600">
                Bayar iuran via Virtual Account, E-Wallet, atau QRIS. Status terupdate otomatis via webhook.
              </p>
            </div>

            <div className="rounded-3xl border border-slate-100 bg-slate-50 p-8 text-center transition hover:-translate-y-1 hover:shadow-md">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 text-white">
                <svg className="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="mt-6 text-xl font-semibold">Transparan & Fair</h3>
              <p className="mt-3 text-sm text-slate-600">
                Undian provably fair, riwayat lengkap, dan pencairan dana yang diaudit oleh Super Admin.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="text-center text-3xl font-semibold">Bagaimana Cara Kerjanya?</h2>
          <div className="mt-12 grid gap-8 md:grid-cols-4">
            {[
              { step: '1', title: 'Daftar & KYC', desc: 'Buat akun dan verifikasi identitas Anda dengan upload KTP.' },
              { step: '2', title: 'Buat / Gabung Grup', desc: 'Buat grup arisan atau bergabung via kode undangan.' },
              { step: '3', title: 'Bayar Iuran', desc: 'Dapatkan invoice otomatis dan bayar via metode pembayaran pilihan.' },
              { step: '4', title: 'Ikut Undian & Cairkan', desc: 'Pengundian fair, pemenang dapat mengajukan pencairan dana.' },
            ].map((item) => (
              <div key={item.step} className="text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-lg font-bold text-white">
                  {item.step}
                </div>
                <h3 className="mt-5 text-lg font-semibold">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto max-w-6xl px-6 text-center text-xs text-slate-500">
          &copy; {new Date().getFullYear()} Arisan Digital. All rights reserved.
        </div>
      </footer>
    </div>
    </>
  );
};

export default Home;
