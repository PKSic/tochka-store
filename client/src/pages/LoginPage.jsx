import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, KeyRound, LogIn } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const DEMO_ACCOUNTS = [
  { label: 'Админ', email: 'admin@tochka.local', pass: 'admin123', role: 'admin' },
  { label: 'Менеджер', email: 'manager@tochka.local', pass: 'manager123', role: 'manager' },
  { label: 'Покупатель', email: 'player@tochka.local', pass: 'player123', role: 'user' },
];

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  const submitCredentials = async (creds) => {
    setError('');
    setSubmitting(true);
    try {
      const user = await login(creds);
      showToast(`Добро пожаловать, ${user.username}`);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Ошибка входа');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Введите email и пароль');
      return;
    }
    submitCredentials({ email, password });
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="glass-panel rounded-2xl border-[var(--border-strong)] p-6 sm:p-8">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--accent-soft)] text-[var(--text-primary)]">
          <LogIn className="h-5 w-5" />
        </div>
        <h1 className="font-display mt-4 text-2xl font-bold text-[var(--text-primary)]">
          Вход в Точка
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Авторизуйтесь для оформления заказов и управления аккаунтом.
        </p>

        {error && (
          <div role="alert" className="mt-4 rounded-lg border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-3.5 py-2.5 text-sm text-[var(--danger)]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-email" className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="player@tochka.local"
              autoComplete="email"
              required
              className="ui-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
              Пароль
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Введите пароль"
                autoComplete="current-password"
                required
                className="ui-input w-full rounded-xl py-2.5 pl-3.5 pr-10 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label="Показать или скрыть пароль"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[var(--accent)] py-2.5 text-sm font-bold text-[var(--accent-fg)] transition-[background-color,transform] duration-150 hover:bg-[var(--accent-hover)] active:scale-[0.98] disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Выполняется вход...' : 'Войти'}
          </button>
        </form>

        {api.isPreviewMode && (
          <div className="mt-6 rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)]/70 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
              <KeyRound className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
              Быстрый вход для проверки ролей
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.role}
                  type="button"
                  disabled={submitting}
                  onClick={() => submitCredentials({ email: acc.email, password: acc.pass })}
                  className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-2 text-center text-xs font-medium text-[var(--text-primary)] transition-[border-color,transform] duration-150 hover:border-[var(--border-hover)] active:scale-[0.97] cursor-pointer"
                >
                  <div>{acc.label}</div>
                  <div className="font-mono-tech text-[10px] text-[var(--text-muted)]">{acc.role}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        <p className="mt-6 text-center text-sm text-[var(--text-secondary)]">
          Нет аккаунта?{' '}
          <Link to="/register" state={{ from: redirectTo }} className="font-semibold text-[var(--text-primary)] underline">
            Зарегистрироваться
          </Link>
        </p>
      </div>
    </div>
  );
}
