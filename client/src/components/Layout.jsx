import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { AlertCircle, Check, Info, X } from 'lucide-react';
import { Header } from './Header';
import { Footer } from './Footer';
import { SnowBackground } from './SnowBackground';
import { useToast } from '../context/ToastContext';

export function Layout({ children }) {
  const { toasts, removeToast } = useToast();
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);

  return (
    <div className="relative flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <div className="ambient-canvas-glow pointer-events-none fixed inset-x-0 top-0 z-0 h-[440px]" aria-hidden="true" />
      <SnowBackground />

      <div className="relative z-10 flex min-h-screen flex-col">
        <Header />
        <main key={pathname} className="page-transition flex-1">
          {children}
        </main>
        <Footer />
      </div>

      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
      >
        {toasts.map((toast) => {
          const isError = toast.type === 'error';
          const isInfo = toast.type === 'info';
          return (
            <div
              key={toast.id}
              className="glass-panel flex items-center justify-between gap-3 rounded-2xl border-[var(--border-strong)] px-4 py-3 text-sm shadow-2xl toast-entrance"
            >
              <div className="flex items-center gap-2.5">
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${
                    isError
                      ? 'border-[var(--danger)]/40 bg-[var(--danger)]/10 text-[var(--danger)]'
                      : 'border-[var(--border-strong)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                  }`}
                >
                  {isError ? (
                    <AlertCircle className="h-3.5 w-3.5" />
                  ) : isInfo ? (
                    <Info className="h-3.5 w-3.5" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                </span>
                <span className="font-medium text-[var(--text-primary)]">{toast.message}</span>
              </div>
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                aria-label="Закрыть уведомление"
                className="rounded-md p-1 text-[var(--text-muted)] transition-[color,transform] duration-150 hover:text-[var(--text-primary)] active:scale-[0.95] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
