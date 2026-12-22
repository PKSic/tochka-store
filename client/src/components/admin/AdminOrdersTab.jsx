import { useEffect, useState } from 'react';
import { Search, Trash2 } from 'lucide-react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatPrice, ORDER_STATUS_META } from '../../utils/format';
import { AdminTableSkeleton } from '../Skeletons';
import { CustomSelect } from '../CustomSelect';

export function AdminOrdersTab() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const loadOrders = () => {
    setLoading(true);
    api
      .getAllOrders()
      .then(setOrders)
      .catch(() => showToast('Не удалось загрузить заказы', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleStatusChange = async (orderId, nextStatus) => {
    try {
      const updated = await api.updateOrderStatus(orderId, nextStatus);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: updated.status } : o))
      );
      showToast(`Статус заказа #${orderId} обновлён`);
    } catch (err) {
      showToast(err.message || 'Не удалось обновить статус', 'error');
    }
  };

  const handleDeleteOrder = async (order) => {
    if (!window.confirm(`Переместить заказ #ТОЧКА-${order.id} в корзину?`)) return;
    try {
      await api.deleteOrder(order.id);
      setOrders((prev) => prev.filter((o) => o.id !== order.id));
      showToast(`Заказ #${order.id} перемещён в корзину`);
    } catch (err) {
      showToast(err.message || 'Не удалось удалить заказ', 'error');
    }
  };

  if (loading) {
    return <AdminTableSkeleton rows={4} />;
  }

  if (orders.length === 0) {
    return (
      <div className="glass-panel rounded-2xl p-10 text-center text-sm text-[var(--text-secondary)]">
        Оформленных заказов пока нет.
      </div>
    );
  }

  const normalizedSearch = search.trim().toLowerCase();
  const filteredOrders = orders.filter((order) => {
    const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
    if (!matchesStatus) return false;
    if (!normalizedSearch) return true;
    const orderRef = `#точка-${order.id}`;
    const itemsText = (order.items || []).map((i) => i.product_title).join(' ');
    return (
      orderRef.includes(normalizedSearch) ||
      String(order.id).includes(normalizedSearch) ||
      (order.username || '').toLowerCase().includes(normalizedSearch) ||
      (order.email || '').toLowerCase().includes(normalizedSearch) ||
      itemsText.toLowerCase().includes(normalizedSearch)
    );
  });

  return (
    <>
      <div className="glass-panel mb-4 flex flex-wrap items-center gap-2.5 rounded-2xl p-3.5 sm:gap-3">
        <h2 className="font-display text-base font-bold text-[var(--text-primary)] sm:text-lg">
          Все заказы
        </h2>
        <span className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs text-[var(--text-secondary)]">
          Заказов:{' '}
          <strong className="font-mono-tech text-[var(--text-primary)]">{filteredOrders.length}</strong>
        </span>
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск заказа..."
            aria-label="Поиск заказа"
            className="ui-input w-full rounded-xl py-1.5 pl-8 pr-3 text-xs sm:text-sm"
          />
        </div>
        <CustomSelect
          size="sm"
          value={statusFilter}
          onChange={setStatusFilter}
          ariaLabel="Фильтр по статусу заказа"
          options={[
            { value: 'all', label: 'Все статусы' },
            ...Object.entries(ORDER_STATUS_META).map(([key, meta]) => ({
              value: key,
              label: meta.label,
              dotClass: meta.dotClass,
            })),
          ]}
        />
      </div>

      {filteredOrders.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center text-sm text-[var(--text-secondary)]">
          По запросу «{search.trim()}» заказы не найдены.
        </div>
      ) : (
        <>
      <div className="space-y-3 md:hidden">
        {filteredOrders.map((order) => (
          <div key={order.id} className="glass-card rounded-2xl p-4">
            <div className="flex items-start justify-between gap-2 border-b border-[var(--border)] pb-3">
              <div>
                <div className="font-mono-tech text-sm font-bold text-[var(--text-primary)]">
                  #ТОЧКА-{order.id}
                </div>
                <div className="font-mono-tech mt-0.5 text-[11px] text-[var(--text-muted)]">
                  {formatDate(order.created_at)}
                </div>
              </div>
              <div className="font-mono-tech text-base font-bold text-[var(--text-primary)]">
                {formatPrice(order.total_price)}
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2.5">
              <span className="font-mono-tech flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] text-xs font-bold uppercase text-[var(--text-primary)]">
                {(order.username || '?').slice(0, 2)}
              </span>
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-[var(--text-primary)]">{order.username}</div>
                <div className="font-mono-tech truncate text-[11px] text-[var(--text-muted)]">{order.email}</div>
              </div>
            </div>

            <ul className="mt-3 space-y-1 border-t border-[var(--border)] pt-3 text-xs text-[var(--text-secondary)]">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-2">
                  <span className="truncate text-[var(--text-primary)]">{item.product_title}</span>
                  <span className="font-mono-tech shrink-0 rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">
                    ×{item.quantity}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-3 flex items-center gap-2 pt-1">
              <CustomSelect
                size="sm"
                className={`flex-1 ${ORDER_STATUS_META[order.status]?.selectClass || ''}`}
                value={order.status}
                onChange={(val) => handleStatusChange(order.id, val)}
                ariaLabel={`Статус заказа #${order.id}`}
                options={Object.entries(ORDER_STATUS_META).map(([key, meta]) => ({
                  value: key,
                  label: meta.label,
                  dotClass: meta.dotClass,
                }))}
              />
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => handleDeleteOrder(order)}
                  title="Переместить в корзину"
                  aria-label={`Удалить заказ #${order.id}`}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--danger)] cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="glass-panel hidden overflow-x-auto rounded-2xl md:block">
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead className="border-b border-[var(--border)] bg-[var(--bg-elevated)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          <tr>
            <th className="px-4 py-3.5">Заказ</th>
            <th className="px-4 py-3.5">Покупатель</th>
            <th className="px-4 py-3.5">Состав</th>
            <th className="px-4 py-3.5">Сумма</th>
            <th className="px-4 py-3.5">Статус</th>
            {isAdmin && <th className="px-4 py-3.5 text-right">Удалить</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border)]">
          {filteredOrders.map((order) => (
            <tr key={order.id} className="transition-colors hover:bg-[var(--bg-elevated)]/45">
              <td className="px-4 py-3.5 align-top">
                <div className="font-mono-tech font-bold text-[var(--text-primary)]">
                  #ТОЧКА-{order.id}
                </div>
                <div className="font-mono-tech mt-0.5 text-xs text-[var(--text-muted)]">
                  {formatDate(order.created_at)}
                </div>
              </td>
              <td className="px-4 py-3.5 align-top">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono-tech flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] text-xs font-bold uppercase text-[var(--text-primary)]">
                    {(order.username || '?').slice(0, 2)}
                  </span>
                  <div>
                    <div className="font-medium text-[var(--text-primary)]">{order.username}</div>
                    <div className="font-mono-tech text-xs text-[var(--text-muted)]">{order.email}</div>
                  </div>
                </div>
              </td>
              <td className="px-4 py-3.5 align-top">
                <ul className="space-y-1 text-xs text-[var(--text-secondary)]">
                  {order.items.map((item) => (
                    <li key={item.id} className="flex items-center gap-1.5">
                      <span className="text-[var(--text-primary)]">{item.product_title}</span>
                      <span className="font-mono-tech rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">
                        ×{item.quantity}
                      </span>
                    </li>
                  ))}
                </ul>
              </td>
              <td className="font-mono-tech px-4 py-3.5 align-top font-semibold text-[var(--text-primary)]">
                {formatPrice(order.total_price)}
              </td>
              <td className="px-4 py-3.5 align-top">
                <CustomSelect
                  size="sm"
                  className={ORDER_STATUS_META[order.status]?.selectClass || ''}
                  value={order.status}
                  onChange={(val) => handleStatusChange(order.id, val)}
                  ariaLabel={`Статус заказа #${order.id}`}
                  options={Object.entries(ORDER_STATUS_META).map(([key, meta]) => ({
                    value: key,
                    label: meta.label,
                    dotClass: meta.dotClass,
                  }))}
                />
              </td>
              {isAdmin && (
                <td className="px-4 py-3.5 align-top text-right">
                  <button
                    type="button"
                    onClick={() => handleDeleteOrder(order)}
                    title="Переместить в корзину"
                    aria-label={`Удалить заказ #${order.id}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-hover)] hover:text-[var(--danger)] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      </div>
        </>
      )}
    </>
  );
}
