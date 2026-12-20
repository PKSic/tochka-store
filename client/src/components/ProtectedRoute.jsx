import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute({ children, roles }) {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-[var(--text-secondary)]">
        Проверка прав доступа...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 text-[var(--danger)]">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <p className="font-mono-tech text-xs uppercase tracking-widest text-[var(--danger)]">
          HTTP 403 Forbidden
        </p>
        <h1 className="font-display mt-2 text-2xl font-bold text-[var(--text-primary)]">
          Доступ запрещён
        </h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Ваша текущая роль ({user.role}) не позволяет открыть этот раздел.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
        >
          На главную
        </Link>
      </div>
    );
  }

  return children;
}
