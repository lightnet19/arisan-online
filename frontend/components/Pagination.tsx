/**
 * Reusable Pagination component.
 * Props: { page, totalPages, onPageChange, showPerPage? }
 */
interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  showPerPage?: boolean;
  perPage?: number;
  onPerPageChange?: (limit: number) => void;
}

export default function Pagination({
  page,
  totalPages,
  onPageChange,
  showPerPage = false,
  perPage = 20,
  onPerPageChange,
}: PaginationProps) {
  if (totalPages <= 1 && !showPerPage) return null;

  const getPageNumbers = (): (number | 'ellipsis')[] => {
    const pages: (number | 'ellipsis')[] = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (page > 3) pages.push('ellipsis');
      const start = Math.max(2, page - 1);
      const end = Math.min(totalPages - 1, page + 1);
      for (let i = start; i <= end; i++) pages.push(i);
      if (page < totalPages - 2) pages.push('ellipsis');
      pages.push(totalPages);
    }
    return pages;
  };

  return (
    <div className="mt-8 flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
      {/* Per-page selector */}
      {showPerPage && onPerPageChange && (
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <span>Tampilkan</span>
          <select
            value={perPage}
            onChange={(e) => onPerPageChange(Number(e.target.value))}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
            aria-label="Jumlah item per halaman"
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </select>
          <span>per halaman</span>
        </div>
      )}
      {(!showPerPage || !onPerPageChange) && <div />}

      {/* Page buttons */}
      {totalPages > 1 && (
        <nav className="flex items-center gap-1" aria-label="Navigasi halaman">
          <button
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            className="rounded-xl px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-30"
            aria-label="Halaman sebelumnya"
          >
            ‹ Prev
          </button>

          {getPageNumbers().map((p, i) =>
            p === 'ellipsis' ? (
              <span key={`e${i}`} className="px-2 text-slate-400">...</span>
            ) : (
              <button
                key={p}
                onClick={() => onPageChange(p)}
                className={`min-w-[2.5rem] rounded-xl px-3 py-2 text-sm font-medium transition ${
                  p === page
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-200'
                }`}
                aria-label={`Halaman ${p}`}
                aria-current={p === page ? 'page' : undefined}
              >
                {p}
              </button>
            )
          )}

          <button
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages}
            className="rounded-xl px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-30"
            aria-label="Halaman berikutnya"
          >
            Next ›
          </button>

          <span className="ml-3 text-xs text-slate-400">
            Halaman {page} dari {totalPages}
          </span>
        </nav>
      )}
    </div>
  );
}
