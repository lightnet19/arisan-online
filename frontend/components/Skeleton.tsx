/** Reusable loading skeleton components */

export function CardSkeleton({ className = '' }: { className?: string }) {
  return (
    <div className={`animate-pulse rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200 ${className}`}>
      <div className="h-4 w-1/3 rounded bg-slate-200" />
      <div className="mt-3 h-3 w-2/3 rounded bg-slate-100" />
      <div className="mt-4 h-8 w-1/4 rounded bg-slate-200" />
    </div>
  );
}

export function TableRowSkeleton({ cols = 4 }: { cols?: number }) {
  return (
    <div className="flex animate-pulse gap-4 border-b border-slate-100 py-4">
      {Array.from({ length: cols }).map((_, i) => (
        <div key={i} className={`h-4 rounded bg-slate-200 ${i === 0 ? 'w-1/6' : i === cols - 1 ? 'w-1/4' : 'w-1/5'}`} />
      ))}
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="mx-auto max-w-4xl px-6 py-10 animate-pulse">
      <div className="rounded-3xl bg-white p-8 shadow-lg ring-1 ring-slate-200">
        <div className="h-8 w-1/3 rounded bg-slate-200" />
        <div className="mt-3 h-4 w-1/2 rounded bg-slate-100" />
        <div className="mt-8 grid gap-6 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="rounded-2xl bg-slate-50 p-6">
              <div className="h-3 w-1/2 rounded bg-slate-200" />
              <div className="mt-2 h-6 w-1/3 rounded bg-slate-200" />
            </div>
          ))}
        </div>
        <div className="mt-8 space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-4 w-full rounded bg-slate-100" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-4 animate-pulse">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <div className="h-5 w-48 rounded bg-slate-200" />
              <div className="h-3 w-32 rounded bg-slate-100" />
            </div>
            <div className="h-8 w-20 rounded-full bg-slate-200" />
          </div>
        </div>
      ))}
    </div>
  );
}
