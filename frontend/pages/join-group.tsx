import { FormEvent, useState } from 'react';
import { useRouter } from 'next/router';
import { apiPost, getToken } from '../utils/api';
import SEOHead from '../components/SEOHead';

const JoinGroupPage = () => {
  const router = useRouter();
  const [inviteCode, setInviteCode] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage('');

    if (!getToken()) {
      setMessage('Silakan login terlebih dahulu.');
      setLoading(false);
      return;
    }

    try {
      const data = await apiPost<{ groupId: number }>('/api/groups/join', { inviteCode });
      router.push(`/groups/${data.groupId}`);
    } catch (err: any) {
      setMessage(err.message || 'Gagal bergabung dengan grup');
    }

    setLoading(false);
  }

  return (
    <>
      <SEOHead title="Gabung Grup" description="Gabung ke grup arisan menggunakan kode undangan." path="/join-group" />
      <main className="min-h-screen bg-slate-50 px-6 py-16 text-slate-900">
      <div className="mx-auto max-w-md rounded-3xl bg-white p-10 shadow-lg">
        <h1 className="text-3xl font-semibold">Gabung Grup</h1>
        <p className="mt-2 text-slate-600">Masukkan kode undangan untuk bergabung ke grup arisan.</p>

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="inviteCode" className="block text-sm font-medium text-slate-700">Kode Undangan</label>
            <input
              id="inviteCode"
              type="text"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 focus:border-slate-500 focus:outline-none"
              placeholder="ABCDEFGH"
              required
            />
          </div>

          {message && <p className="text-sm text-red-600">{message}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-2xl bg-slate-900 px-4 py-3 text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Memproses...' : 'Gabung'}
          </button>
        </form>
      </div>
    </main>    </>  );
};

export default JoinGroupPage;
