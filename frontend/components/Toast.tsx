/**
 * Toast notification system.
 * Provides a context-based toast stack with auto-dismiss.
 * Usage: const { showToast } = useToast(); showToast('Success!', 'success');
 */
import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';

type ToastType = 'success' | 'error' | 'info' | 'warning';

interface Toast {
  id: number;
  message: string;
  type: ToastType;
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType, duration?: number) => void;
}

const ToastContext = createContext<ToastContextValue>({ showToast: () => {} });

let nextId = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((message: string, type: ToastType = 'info', duration = 4000) => {
    const id = nextId++;
    setToasts((prev) => [...prev.slice(-4), { id, message, type }]); // max 5 toasts

    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const iconMap: Record<ToastType, string> = {
    success: '✅',
    error: '❌',
    info: 'ℹ️',
    warning: '⚠️',
  };

  const colorMap: Record<ToastType, string> = {
    success: 'border-l-emerald-500 bg-emerald-50 text-emerald-800',
    error: 'border-l-red-500 bg-red-50 text-red-700',
    info: 'border-l-blue-500 bg-blue-50 text-blue-800',
    warning: 'border-l-amber-500 bg-amber-50 text-amber-800',
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {/* Toast Container — fixed bottom-right */}
      <div
        className="fixed bottom-6 right-6 z-[100] flex flex-col gap-3 pointer-events-none"
        aria-live="polite"
        aria-label="Notifikasi"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center gap-3 rounded-2xl border-l-4 px-5 py-4 shadow-lg ring-1 ring-black/5 transition-all duration-300 animate-slide-up ${colorMap[toast.type]}`}
            role="alert"
          >
            <span className="text-lg">{iconMap[toast.type]}</span>
            <p className="text-sm font-medium flex-1">{toast.message}</p>
            <button
              onClick={() => dismissToast(toast.id)}
              className="text-current opacity-50 hover:opacity-100 ml-2"
              aria-label="Tutup notifikasi"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  return useContext(ToastContext);
}
