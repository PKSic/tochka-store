import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardList,
  LogOut,
  Mail,
  Save,
  ShieldCheck,
  User,
  Wallet,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate, formatPrice, ORDER_STATUS_META, ROLE_META } from '../utils/format';

export function ProfilePage() {
  const { user, isStaff, updateProfile, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [username, setUsername] = useState(user?.username || '');
  const [email, setEmail] = useState(user?.email || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  useEffect(() => {
    setUsername(user?.username || '');
    setEmail(user?.email || '');
  }, [user?.username, user?.email]);

  useEffect(() => {
    let active = true;
    setLoadingOrders(true);
    api
      .getMyOrders()
      .then((list) => {
        if (active) setOrders(list);
      })
      .catch(() => {
        if (active) setOrders([]);
      })
      .finally(() => {
        if (active) setLoadingOrders(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const totalSpent = orders.reduce((sum, o) => sum + Number(o.total_price || 0), 0);
  const completedCount = orders.filter((o) => o.status === 'completed').length;
  const recentOrders = orders.slice(0, 4);
  const roleLabel = ROLE_META[user?.role]?.label || user?.role || 'Покупатель';

  const handleSave = async (e) => {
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
    setSaving(true);
    try {
      await updateProfile({ username: username.trim(), email: email.trim() });
      showToast('Профиль обновлён');
    } catch (err) {
      setError(err.message || 'Не удалось сохранить изменения');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    showToast('Вы вышли из аккаунта', 'info');
    navigate('/');
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="glass-panel flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="flex items-center gap-4 min-w-0">
          <div className="font-mono-tech flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--accent-soft)] text-lg font-bold uppercase text-[var(--text-primary)]">
            {(user?.username || '?').slice(0, 2)}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display truncate text-xl font-bold text-[var(--text-primary)] sm:text-2xl">
                {user?.username}
              </h1>
              <span className="font-mono-tech rounded-md border border-[var(--border-strong)] bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-semibold uppercase text-[var(--text-primary)]">
                {roleLabel}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1 font-mono-tech">
                <Mail className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                {user?.email}
              </span>
              <span className="inline-flex items-center gap-1 font-mono-tech">
                <Calendar className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                {formatDate(user?.created_at)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isStaff && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--accent-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)]"
            >
              <ShieldCheck className="h-4 w-4" />
              Админ-панель
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--danger)] transition-colors hover:border-[var(--danger)]/40 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Выйти
          </button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <div className="glass-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-[var(--text-secondary)]">Всего заказов</div>
              <div className="font-mono-tech mt-2 text-2xl font-bold text-[var(--text-primary)]">
                {loadingOrders ? '—' : orders.length}
              </div>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-primary)]">
              <ClipboardList className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-[var(--text-secondary)]">Сумма покупок</div>
              <div className="font-mono-tech mt-2 text-2xl font-bold text-[var(--text-primary)]">
                {loadingOrders ? '—' : formatPrice(totalSpent)}
              </div>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-primary)]">
              <Wallet className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-[var(--text-secondary)]">Завершённых</div>
              <div className="font-mono-tech mt-2 text-2xl font-bold text-[var(--text-primary)]">
                {loadingOrders ? '—' : completedCount}
              </div>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-primary)]">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="glass-panel rounded-2xl p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-[var(--text-primary)]" />
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              Личные данные
            </h2>
          </div>

          {error && (
            <div role="alert" className="mt-4 rounded-lg border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-3 py-2 text-xs text-[var(--danger)]">
              {error}
            </div>
          )}

          <form onSubmit={handleSave} className="mt-4 space-y-4">
            <div>
              <label htmlFor="profile-username" className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
                Никнейм
              </label>
              <input
                id="profile-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                className="ui-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="profile-email" className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
                Email
              </label>
              <input
                id="profile-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="ui-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] py-2.5 text-sm font-bold text-[var(--accent-fg)] transition-[background-color,transform] duration-150 hover:bg-[var(--accent-hover)] active:scale-[0.98] disabled:opacity-60 cursor-pointer"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Сохранение...' : 'Сохранить изменения'}
            </button>
          </form>
        </div>

        <div className="glass-panel rounded-2xl p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              Последние заказы
            </h2>
            <Link
              to="/orders"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-primary)] hover:underline"
            >
              Все заказы
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loadingOrders ? (
            <div className="mt-4 py-8 text-center text-sm text-[var(--text-muted)]">
              Загрузка заказов...
            </div>
          ) : recentOrders.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-[var(--border)] p-6 text-center">
              <p className="text-sm text-[var(--text-secondary)]">У вас пока нет оформленных заказов.</p>
              <Link
                to="/catalog"
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-fg)]"
              >
                Перейти в каталог
              </Link>
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              {recentOrders.map((order) => {
                const meta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.new;
                return (
                  <Link
                    key={order.id}
                    to="/orders"
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)]/55 px-3.5 py-3 transition-colors hover:border-[var(--border-hover)]"
                  >
                    <div className="min-w-0">
                      <div className="font-mono-tech text-sm font-bold text-[var(--text-primary)]">
                        #ТОЧКА-{order.id}
                      </div>
                      <div className="font-mono-tech mt-0.5 text-[11px] text-[var(--text-muted)]">
                        {formatDate(order.created_at)} · {(order.items || []).length} поз.
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium ${meta.badgeClass}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} aria-hidden="true" />
                        {meta.label}
                      </span>
                      <span className="font-mono-tech text-sm font-bold text-[var(--text-primary)]">
                        {formatPrice(order.total_price)}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
