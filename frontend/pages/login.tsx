import { FormEvent, useState } from 'react';
import { useRouter } from 'next/router';
import { apiPost, setTokens } from '../utils/api';
import SEOHead from '../components/SEOHead';

const LoginPage = () => {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      const data = await apiPost<{ accessToken: string; refreshToken: string }>('/api/auth/login', { email, password });
      setTokens(data.accessToken, data.refreshToken);
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Login gagal');
    }

    setLoading(false);
  }

  return (
    <>
      <SEOHead title="Masuk" description="Masuk ke akun Arisan Digital untuk mengelola grup arisan." path="/login" />
      <main className="min-h-screen bg-slate-50 px-6 py-16 text-slate-900">
      <div className="mx-auto max-w-md rounded-3xl bg-white p-10 shadow-lg">
        <h1 className="text-3xl font-semibold">Masuk ke Arisan Digital</h1>
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-700">
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 focus:border-slate-500 focus:outline-none"
              placeholder="nama@email.com"
              required
            />
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-slate-700">
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 focus:border-slate-500 focus:outline-none"
              placeholder="Masukkan password"
              required
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-2xl bg-slate-900 px-4 py-3 text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Memproses...' : 'Masuk'}
          </button>
          <p className="text-center text-sm text-slate-500">
            Belum punya akun?{' '}
            <a href="/register" className="font-medium text-slate-900 hover:underline">
              Daftar di sini
            </a>
          </p>
        </form>
      </div>
    </main>    </>  );
};

export default LoginPage;
