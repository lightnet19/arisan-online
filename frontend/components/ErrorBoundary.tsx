/**
 * Error Boundary — catches React render errors and shows a fallback UI.
 */
import { Component, type ReactNode, type ErrorInfo } from 'react';
import Link from 'next/link';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('[ErrorBoundary]', error.message, errorInfo);
    this.props.onError?.(error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;

      return (
        <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 px-6 text-center">
          <p className="text-5xl">⚠️</p>
          <h2 className="text-2xl font-semibold text-slate-900">Terjadi Kesalahan</h2>
          <p className="max-w-md text-sm text-slate-600">
            Silakan coba refresh halaman atau hubungi support jika masalah berlanjut.
          </p>
          <p className="text-xs text-slate-400">{this.state.error?.message}</p>
          <div className="mt-2 flex gap-3">
            <button
              onClick={() => this.setState({ hasError: false, error: undefined })}
              className="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Coba Lagi
            </button>
            <Link
              href="/dashboard"
              className="rounded-2xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:border-slate-300"
            >
              Dashboard
            </Link>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
