import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function RegisterPage() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [showPolicy, setShowPolicy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (username.trim().length < 3) {
      setError('Никнейм должен содержать минимум 3 символа');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Введите корректный адрес email');
      return;
    }
    if (password.length < 6) {
      setError('Пароль должен содержать минимум 6 символов');
      return;
    }
    if (password !== confirmPassword) {
      setError('Пароли не совпадают');
      return;
    }
    if (!privacyConsent) {
      setError('Необходимо дать согласие на хранение и обработку персональных данных');
      return;
    }

    setSubmitting(true);
    try {
      const user = await register({ username, email, password, privacy_consent: privacyConsent });
      showToast(`Аккаунт ${user.username} создан`);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Не удалось создать аккаунт');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="glass-panel rounded-2xl border-[var(--border-strong)] p-6 sm:p-8">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--accent-soft)] text-[var(--text-primary)]">
          <UserPlus className="h-5 w-5" />
        </div>
        <h1 className="font-display mt-4 text-2xl font-bold text-[var(--text-primary)]">
          Регистрация
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Создайте учётную запись покупателя Точка.
        </p>

        {error && (
          <div role="alert" className="mt-4 rounded-lg border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-3.5 py-2.5 text-sm text-[var(--danger)]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="reg-username" className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
              Никнейм
            </label>
            <input
              id="reg-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="SteveBuilder"
              required
              className="ui-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
              Email
            </label>
            <input
              id="reg-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="steve@example.com"
              autoComplete="email"
              required
              className="ui-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="reg-password" className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
              Пароль
            </label>
            <div className="relative">
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Минимум 6 символов"
                autoComplete="new-password"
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

          <div>
            <label htmlFor="reg-confirm" className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
              Подтверждение пароля
            </label>
            <input
              id="reg-confirm"
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Повторите пароль"
              autoComplete="new-password"
              required
              className="ui-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)]/60 p-3">
            <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              <input
                id="reg-consent"
                type="checkbox"
                checked={privacyConsent}
                onChange={(e) => setPrivacyConsent(e.target.checked)}
                required
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-[var(--border-strong)] accent-[var(--accent)] cursor-pointer"
              />
              <span>
                Я даю согласие на{' '}
                <button
                  type="button"
                  onClick={() => setShowPolicy((prev) => !prev)}
                  className="font-semibold text-[var(--text-primary)] underline hover:opacity-80 cursor-pointer"
                >
                  хранение и обработку персональных данных
                </button>{' '}
                (никнейм, email, история заказов) для работы сервиса Точка.
              </span>
            </label>
            {showPolicy && (
              <div className="mt-2.5 border-t border-[var(--border)] pt-2.5 text-[11px] leading-relaxed text-[var(--text-muted)]">
                Данные используются только для авторизации, оформления и выдачи цифровых заказов, а также
                связи с поддержкой. Передача третьим лицам не осуществляется. В любой момент вы можете
                изменить данные в личном кабинете или запросить удаление аккаунта у администратора.
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting || !privacyConsent}
            className="w-full rounded-xl bg-[var(--accent)] py-2.5 text-sm font-bold text-[var(--accent-fg)] transition-[background-color,transform] duration-150 hover:bg-[var(--accent-hover)] active:scale-[0.98] disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Создание аккаунта...' : 'Зарегистрироваться'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[var(--text-secondary)]">
          Уже есть аккаунт?{' '}
          <Link to="/login" state={{ from: redirectTo }} className="font-semibold text-[var(--text-primary)] underline">
            Войти
          </Link>
        </p>
      </div>
    </div>
  );
}
