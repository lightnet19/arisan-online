import { ReactNode, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { apiGet, apiPost, getToken, clearTokens } from '../utils/api';

interface UserToken {
  id: number;
  email: string;
  role: string;
  name?: string;
}

function parseJwt(token: string): UserToken | null {
  try {
    const payload = token.split('.')[1];
    const decoded = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(
      decodeURIComponent(
        decoded
          .split('')
          .map((c) => `%${('00' + c.charCodeAt(0).toString(16)).slice(-2)}`)
          .join('')
      )
    );
  } catch {
    return null;
  }
}

export default function Layout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<UserToken | null>(null);
  const [kycStatus, setKycStatus] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isLoggedIn = !!user;

  useEffect(() => {
    const token = getToken();
    if (token) {
      const parsed = parseJwt(token);
      setUser(parsed);

      // Fetch KYC status
      async function loadKyc() {
        try {
          const data = await apiGet<{ kyc_status: string }>('/api/kyc');
          if (data.kyc_status) setKycStatus(data.kyc_status);
        } catch { /* ignore */ }
      }
      loadKyc();
    }
  }, []);

  const handleLogout = async () => {
    try {
      await apiPost('/api/auth/logout');
    } catch { /* ignore */ }
    clearTokens();
    router.push('/');
  };

  // Don't show navbar on landing page
  const isLanding = router.pathname === '/';
  if (isLanding) return <>{children}</>;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Skip link for keyboard users */}
      <a href="#main-content" className="skip-link">
        Lompat ke konten utama
      </a>

      <nav className="sticky top-0 z-50 border-b border-slate-200 bg-white/80 backdrop-blur-md" aria-label="Navigasi utama">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/dashboard" className="text-lg font-bold tracking-tight text-slate-900">
            Arisan Digital
          </Link>

          {/* Desktop Nav */}
          <div className="hidden items-center gap-4 md:flex">
            {isLoggedIn ? (
              <>
                <Link href="/dashboard" className="text-sm font-medium text-slate-600 hover:text-slate-900">
                  Dashboard
                </Link>
                <Link href="/invoices" className="text-sm font-medium text-slate-600 hover:text-slate-900">
                  Invoice
                </Link>
                <Link href="/kyc" className="text-sm font-medium text-slate-600 hover:text-slate-900">
                  KYC
                </Link>
                {user?.role === 'super_admin' && (
                  <>
                    <Link href="/admin" className="text-sm font-medium text-slate-600 hover:text-slate-900">
                      Admin Panel
                    </Link>
                    <Link href="/admin/kyc" className="text-sm font-medium text-slate-600 hover:text-slate-900">
                      Admin KYC
                    </Link>
                    <Link href="/admin/withdrawals" className="text-sm font-medium text-slate-600 hover:text-slate-900">
                      Withdrawals
                    </Link>
                  </>
                )}
                <div className="ml-4 flex items-center gap-3 border-l border-slate-200 pl-4">
                  <div className="text-right text-xs">
                    <p className="font-medium text-slate-900">{user.email}</p>
                    {kycStatus && (
                      <span
                        className={`inline-block mt-0.5 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          kycStatus === 'approved'
                            ? 'bg-emerald-100 text-emerald-700'
                            : kycStatus === 'pending'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-red-100 text-red-700'
                        }`}
                      >
                        KYC: {kycStatus.toUpperCase()}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={handleLogout}
                    className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                  >
                    Logout
                  </button>
                </div>
              </>
            ) : (
              <div className="flex gap-3">
                <Link href="/login" className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800">
                  Masuk
                </Link>
                <Link href="/register" className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-700 hover:border-slate-300">
                  Daftar
                </Link>
              </div>
            )}
          </div>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="rounded-xl border border-slate-200 p-2 md:hidden"
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {mobileMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-6 py-4 md:hidden">
            <div className="flex flex-col gap-3">
              {isLoggedIn ? (
                <>
                  <Link href="/dashboard" className="text-sm font-medium text-slate-700" onClick={() => setMobileMenuOpen(false)}>
                    Dashboard
                  </Link>
                  <Link href="/invoices" className="text-sm font-medium text-slate-700" onClick={() => setMobileMenuOpen(false)}>
                    Invoice
                  </Link>
                  <Link href="/kyc" className="text-sm font-medium text-slate-700" onClick={() => setMobileMenuOpen(false)}>
                    KYC
                  </Link>
                  {user?.role === 'super_admin' && (
                    <>
                      <Link href="/admin" className="text-sm font-medium text-slate-700" onClick={() => setMobileMenuOpen(false)}>
                        Admin Panel
                      </Link>
                      <Link href="/admin/kyc" className="text-sm font-medium text-slate-700" onClick={() => setMobileMenuOpen(false)}>
                        Admin KYC
                      </Link>
                      <Link href="/admin/withdrawals" className="text-sm font-medium text-slate-700" onClick={() => setMobileMenuOpen(false)}>
                        Withdrawals
                      </Link>
                    </>
                  )}
                  <hr className="border-slate-200" />
                  <p className="text-xs text-slate-500">{user.email}</p>
                  {kycStatus && <p className="text-xs text-slate-500">KYC: {kycStatus}</p>}
                  <button onClick={handleLogout} className="rounded-xl bg-slate-100 px-4 py-2 text-left text-sm font-medium text-slate-700">
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link href="/login" className="rounded-xl bg-slate-900 px-4 py-2.5 text-center text-sm font-medium text-white">
                    Masuk
                  </Link>
                  <Link href="/register" className="rounded-xl border border-slate-200 px-4 py-2.5 text-center text-sm font-medium text-slate-700">
                    Daftar
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </nav>

      <main id="main-content" role="main">{children}</main>

      <footer className="border-t border-slate-200 bg-white py-6">
        <div className="mx-auto max-w-6xl px-6 text-center text-xs text-slate-500">
          &copy; {new Date().getFullYear()} Arisan Digital. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
