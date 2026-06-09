/**
 * ErrorState — reusable component for error states with retry action.
 * Usage: <ErrorState message="Gagal memuat data." onRetry={loadData} backHref="/dashboard" />
 */
import Link from 'next/link';

interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
  backHref?: string;
}

export default function ErrorState({ message, onRetry, backHref }: ErrorStateProps) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-5xl">❌</p>
      <p className="text-lg font-semibold text-slate-900">{message}</p>
      <div className="mt-2 flex gap-3">
        {onRetry && (
          <button
            onClick={onRetry}
            className="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Coba Lagi
          </button>
        )}
        {backHref && (
          <Link
            href={backHref}
            className="rounded-2xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:border-slate-300"
          >
            Kembali
          </Link>
        )}
      </div>
    </div>
  );
}
