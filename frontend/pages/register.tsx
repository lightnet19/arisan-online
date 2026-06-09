import { FormEvent, useState } from 'react';
import { useRouter } from 'next/router';
import { apiPost } from '../utils/api';
import SEOHead from '../components/SEOHead';
import PasswordStrength from '../components/PasswordStrength';

const RegisterPage = () => {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      await apiPost('/api/auth/register', { name, email, password });
      router.push('/login');
    } catch (err: any) {
      setError(err.message || 'Pendaftaran gagal');
    }

    setLoading(false);
  }

  return (
    <>
      <SEOHead title="Daftar" description="Daftar akun Arisan Digital untuk mulai mengelola arisan secara digital." path="/register" />
      <main className="min-h-screen bg-slate-50 px-6 py-16 text-slate-900">
      <div className="mx-auto max-w-md rounded-3xl bg-white p-10 shadow-lg">
        <h1 className="text-3xl font-semibold">Daftar Arisan Digital</h1>
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-slate-700">
              Nama Lengkap
            </label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 focus:border-slate-500 focus:outline-none"
              required
            />
          </div>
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
              required
              minLength={8}
              aria-describedby="password-strength"
            />
            <div id="password-strength">
              <PasswordStrength password={password} />
            </div>
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-2xl bg-slate-900 px-4 py-3 text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Memproses...' : 'Daftar'}
          </button>

          <p className="text-center text-sm text-slate-500">
            Sudah punya akun?{' '}
            <a href="/login" className="font-medium text-slate-900 hover:underline">
              Masuk di sini
            </a>
          </p>
        </form>
      </div>
    </main>    </>  );
};

export default RegisterPage;
