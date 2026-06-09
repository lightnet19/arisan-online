/**
 * EmptyState — reusable component for empty data states.
 * Usage: <EmptyState icon="📭" title="Belum ada data" action={{ label: "Buat Baru", href: "/create" }} />
 */
import Link from 'next/link';

interface EmptyStateProps {
  icon?: string;
  title: string;
  description?: string;
  action?: {
    label: string;
    href?: string;
    onClick?: () => void;
  };
}

export default function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
      {icon && <p className="text-5xl">{icon}</p>}
      <h3 className={`font-semibold text-slate-900 ${icon ? 'mt-5' : ''}`}>{title}</h3>
      {description && <p className="mt-2 text-sm text-slate-500">{description}</p>}
      {action && (
        <div className="mt-6">
          {action.href ? (
            <Link
              href={action.href}
              className="inline-block rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800"
            >
              {action.label}
            </Link>
          ) : (
            <button
              onClick={action.onClick}
              className="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800"
            >
              {action.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
