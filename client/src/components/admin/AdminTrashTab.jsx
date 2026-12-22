import { useEffect, useState } from 'react';
import { Box, ClipboardList, RotateCcw, Trash2, Users } from 'lucide-react';
import { api } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatPrice, ROLE_META } from '../../utils/format';
import { AdminTableSkeleton } from '../Skeletons';

export function AdminTrashTab({ onCountChange }) {
  const { showToast } = useToast();
  const [section, setSection] = useState('products');
  const [loading, setLoading] = useState(true);
  const [trash, setTrash] = useState({ products: [], orders: [], users: [] });

  const loadTrash = () => {
    setLoading(true);
    api
      .getTrash()
      .then((data) => {
        const next = {
          products: data.products || [],
          orders: data.orders || [],
          users: data.users || [],
        };
        setTrash(next);
        if (onCountChange) {
          onCountChange(next.products.length + next.orders.length + next.users.length);
        }
      })
      .catch(() => showToast('Не удалось загрузить корзину удалённых', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadTrash();
  }, []);

  const handleRestore = async (type, id, label) => {
    try {
      if (type === 'products') await api.restoreProduct(id);
      if (type === 'orders') await api.restoreOrder(id);
      if (type === 'users') await api.restoreUser(id);
      showToast(`${label} восстановлен`);
      loadTrash();
    } catch (err) {
      showToast(err.message || 'Не удалось восстановить', 'error');
    }
  };

  const handlePermanentDelete = async (type, id, label) => {
    if (!window.confirm(`Удалить «${label}» навсегда? Это действие нельзя отменить.`)) return;
    try {
      if (type === 'products') await api.permanentDeleteProduct(id);
      if (type === 'orders') await api.permanentDeleteOrder(id);
      if (type === 'users') await api.permanentDeleteUser(id);
      showToast(`${label} удалён навсегда`);
      loadTrash();
    } catch (err) {
      showToast(err.message || 'Не удалось удалить навсегда', 'error');
    }
  };

  const sections = [
    { id: 'products', label: 'Товары', count: trash.products.length, icon: Box },
    { id: 'orders', label: 'Заказы', count: trash.orders.length, icon: ClipboardList },
    { id: 'users', label: 'Пользователи', count: trash.users.length, icon: Users },
  ];

  const activeList = trash[section] || [];

  return (
    <div>
      <div className="glass-panel mb-4 flex flex-col items-stretch justify-between gap-3 rounded-2xl p-3.5 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-base font-bold text-[var(--text-primary)] sm:text-lg">
            Корзина удалённых объектов
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Доступно только администратору. Можно восстановить или удалить навсегда.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)]/65 p-1">
          {sections.map((s) => {
            const Icon = s.icon;
            const active = section === s.id;
            return (
              <button
                key={s.id}
                type="button"
                data-active={active}
                onClick={() => setSection(s.id)}
                className="ui-segmented-btn gap-1.5 px-3 text-xs"
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{s.label}</span>
                <span className="font-mono-tech rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px]">
                  {s.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <AdminTableSkeleton rows={3} />
      ) : activeList.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center text-sm text-[var(--text-secondary)]">
          <Trash2 className="mx-auto mb-2 h-6 w-6 text-[var(--text-muted)]" />
          В этом разделе корзины пусто.
        </div>
      ) : (
        <div className="space-y-2.5">
          {section === 'products' &&
            trash.products.map((product) => (
              <div key={product.id} className="glass-card flex flex-col justify-between gap-3 rounded-2xl p-4 sm:flex-row sm:items-center">
                <div className="flex min-w-0 items-center gap-3">
                  <img
                    src={product.image_url}
                    alt={product.title}
                    className="h-12 w-16 shrink-0 rounded-lg border border-[var(--border)] object-cover opacity-80"
                  />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-[var(--text-primary)]">
                      {product.title}
                    </div>
                    <div className="font-mono-tech text-[11px] text-[var(--text-muted)]">
                      #{product.id} · {formatPrice(product.price)} · удалён {formatDate(product.deleted_at)}
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleRestore('products', product.id, `Товар «${product.title}»`)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-600/40 bg-emerald-500/12 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Восстановить
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePermanentDelete('products', product.id, product.title)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-500/12 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-500/20 dark:text-red-300 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Навсегда
                  </button>
                </div>
              </div>
            ))}

          {section === 'orders' &&
            trash.orders.map((order) => (
              <div key={order.id} className="glass-card flex flex-col justify-between gap-3 rounded-2xl p-4 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <div className="font-mono-tech text-sm font-bold text-[var(--text-primary)]">
                    #ТОЧКА-{order.id} · {formatPrice(order.total_price)}
                  </div>
                  <div className="font-mono-tech text-[11px] text-[var(--text-muted)]">
                    {order.username || order.email} · удалён {formatDate(order.deleted_at)}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleRestore('orders', order.id, `Заказ #${order.id}`)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-600/40 bg-emerald-500/12 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Восстановить
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePermanentDelete('orders', order.id, `Заказ #${order.id}`)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-500/12 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-500/20 dark:text-red-300 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Навсегда
                  </button>
                </div>
              </div>
            ))}

          {section === 'users' &&
            trash.users.map((u) => (
              <div key={u.id} className="glass-card flex flex-col justify-between gap-3 rounded-2xl p-4 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[var(--text-primary)]">{u.username}</span>
                    <span className="rounded border border-[var(--border)] bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)]">
                      {ROLE_META[u.role]?.label || u.role}
                    </span>
                  </div>
                  <div className="font-mono-tech text-[11px] text-[var(--text-muted)]">
                    {u.email} · удалён {formatDate(u.deleted_at)}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleRestore('users', u.id, `Пользователь ${u.username}`)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-600/40 bg-emerald-500/12 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Восстановить
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePermanentDelete('users', u.id, u.username)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-500/12 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-500/20 dark:text-red-300 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Навсегда
                  </button>
                </div>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
