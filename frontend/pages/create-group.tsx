import { FormEvent, useState } from 'react';
import { useRouter } from 'next/router';
import { apiPost, getToken } from '../utils/api';
import SEOHead from '../components/SEOHead';

const CreateGroupPage = () => {
  const router = useRouter();
  const [name, setName] = useState('');
  const [type, setType] = useState('money');
  const [cycle, setCycle] = useState('monthly');
  const [baseAmount, setBaseAmount] = useState('');
  const [maxMembers, setMaxMembers] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    setLoading(true);

    if (!getToken()) {
      setMessage('Silakan login terlebih dahulu.');
      setLoading(false);
      return;
    }

    try {
      await apiPost('/api/groups', {
        name,
        type,
        cycle,
        baseAmount: Number(baseAmount),
        maxMembers: Number(maxMembers),
      });
      router.push('/dashboard');
    } catch (err: any) {
      setMessage(err.message || 'Gagal membuat grup');
    }

    setLoading(false);
  }

  return (
    <>
      <SEOHead title="Buat Grup" description="Buat grup arisan baru — tentukan tipe, siklus, nominal iuran, dan jumlah anggota." path="/create-group" />
      <main className="min-h-screen bg-slate-50 px-6 py-16 text-slate-900">
      <div className="mx-auto max-w-3xl rounded-3xl bg-white p-10 shadow-lg">
        <h1 className="text-3xl font-semibold">Buat Grup Arisan</h1>
        <p className="mt-2 text-slate-600">Isi informasi grup untuk memulai arisan uang atau barang.</p>

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-slate-700">Nama Grup</label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 focus:border-slate-500 focus:outline-none"
              required
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="type" className="block text-sm font-medium text-slate-700">Tipe Arisan</label>
              <select
                id="type"
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 focus:border-slate-500 focus:outline-none"
              >
                <option value="money">Uang</option>
                <option value="goods">Barang</option>
              </select>
            </div>
            <div>
              <label htmlFor="cycle" className="block text-sm font-medium text-slate-700">Siklus</label>
              <select
                id="cycle"
                value={cycle}
                onChange={(e) => setCycle(e.target.value)}
                className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 focus:border-slate-500 focus:outline-none"
              >
                <option value="weekly">Mingguan</option>
                <option value="monthly">Bulanan</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="baseAmount" className="block text-sm font-medium text-slate-700">Nominal Iuran</label>
              <input
                id="baseAmount"
                type="number"
                min="0"
                value={baseAmount}
                onChange={(e) => setBaseAmount(e.target.value)}
                className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 focus:border-slate-500 focus:outline-none"
                required
              />
            </div>
            <div>
              <label htmlFor="maxMembers" className="block text-sm font-medium text-slate-700">Maksimal Anggota</label>
              <input
                id="maxMembers"
                type="number"
                min="2"
                value={maxMembers}
                onChange={(e) => setMaxMembers(e.target.value)}
                className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 focus:border-slate-500 focus:outline-none"
                required
              />
            </div>
          </div>

          {message && <p className="text-sm text-red-600">{message}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-2xl bg-slate-900 px-4 py-3 text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Menyimpan...' : 'Buat Grup'}
          </button>
        </form>
      </div>
    </main>    </>  );
};

export default CreateGroupPage;
