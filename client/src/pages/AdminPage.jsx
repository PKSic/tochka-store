import { useEffect, useState } from 'react';
import { Box, ClipboardList, History, ShieldCheck, Trash2, Users, Wallet } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { formatPrice } from '../utils/format';
import { AdminProductsTab } from '../components/admin/AdminProductsTab';
import { AdminOrdersTab } from '../components/admin/AdminOrdersTab';
import { AdminUsersTab } from '../components/admin/AdminUsersTab';
import { AdminLogsTab } from '../components/admin/AdminLogsTab';
import { AdminTrashTab } from '../components/admin/AdminTrashTab';

export function AdminPage() {
  const { user, isAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState('products');
  const [stats, setStats] = useState({ revenue: 0, ordersCount: 0, thirdCount: 0 });
  const [trashCount, setTrashCount] = useState(0);

  useEffect(() => {
    let active = true;
    const requests = [
      api.getAllOrders(),
      isAdmin ? api.getUsers() : api.getProducts({ includeInactive: true }),
      ...(isAdmin ? [api.getTrash().catch(() => ({ products: [], orders: [], users: [] }))] : []),
    ];
    Promise.all(requests)
      .then(([orders, thirdList, trashData]) => {
        if (!active) return;
        const revenue = orders.reduce((sum, o) => sum + Number(o.total_price || 0), 0);
        setStats({
          revenue,
          ordersCount: orders.length,
          thirdCount: thirdList.length,
        });
        if (trashData) {
          setTrashCount(
            (trashData.products?.length || 0) +
              (trashData.orders?.length || 0) +
              (trashData.users?.length || 0)
          );
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAdmin, activeTab]);

  const tabs = [
    { id: 'products', label: 'Товары', icon: Box },
    { id: 'orders', label: 'Заказы', icon: ClipboardList },
    ...(isAdmin ? [{ id: 'users', label: 'Пользователи', icon: Users }] : []),
    { id: 'logs', label: 'История', icon: History },
    ...(isAdmin ? [{ id: 'trash', label: 'Корзина', icon: Trash2, count: trashCount }] : []),
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border)] pb-6 lg:flex-row lg:items-center">
        <div className="min-w-0">
          <span className="font-mono-tech text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Панель управления
          </span>
          <div className="mt-1.5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-5">
            <h1 className="font-display break-words text-xl font-bold text-[var(--text-primary)] sm:text-3xl">
              Управление Точка
            </h1>
            <div
              className="flex w-full flex-wrap gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)]/65 p-1 sm:inline-flex sm:w-auto"
              role="tablist"
              aria-label="Разделы управления"
            >
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    data-active={active}
                    onClick={() => setActiveTab(tab.id)}
                    className="ui-segmented-btn justify-center gap-1.5 px-2.5 text-xs sm:px-3.5 sm:text-sm"
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                    <span className="truncate">{tab.label}</span>
                    {tab.count > 0 && (
                      <span className="font-mono-tech rounded-full bg-[var(--accent-fg)]/15 px-1.5 py-0.5 text-[10px] font-bold">
                        {tab.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            Каталог цифровых товаров, статусы заказов и роли пользователей
          </p>
        </div>
        <div className="glass-panel inline-flex shrink-0 items-center self-start gap-2 rounded-xl px-3.5 py-2 text-xs text-[var(--text-secondary)] lg:self-auto">
          <ShieldCheck className="h-4 w-4 text-[var(--text-primary)]" />
          <span>Роль:</span>
          <strong className="font-mono-tech rounded-md border border-[var(--border)] bg-[var(--accent-soft)] px-1.5 py-0.5 uppercase text-[var(--text-primary)]">
            {user?.role}
          </strong>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <div className="glass-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-[var(--text-secondary)]">Выручка (демо)</div>
              <div className="font-mono-tech mt-2 text-2xl font-bold text-[var(--text-primary)]">
                {formatPrice(stats.revenue)}
              </div>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-primary)]">
              <Wallet className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-2 text-[11px] text-[var(--text-muted)]">Сумма оформленных заказов</p>
        </div>

        <div className="glass-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-[var(--text-secondary)]">Заказов</div>
              <div className="font-mono-tech mt-2 text-2xl font-bold text-[var(--text-primary)]">
                {stats.ordersCount}
              </div>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-primary)]">
              <ClipboardList className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-2 text-[11px] text-[var(--text-muted)]">Всего записей в базе</p>
        </div>

        <div className="glass-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-[var(--text-secondary)]">
                {isAdmin ? 'Пользователей' : 'Товаров в базе'}
              </div>
              <div className="font-mono-tech mt-2 text-2xl font-bold text-[var(--text-primary)]">
                {stats.thirdCount}
              </div>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-primary)]">
              {isAdmin ? <Users className="h-5 w-5" /> : <Box className="h-5 w-5" />}
            </div>
          </div>
          <p className="mt-2 text-[11px] text-[var(--text-muted)]">
            {isAdmin ? 'Аккаунтов в системе' : 'Позиций в каталоге'}
          </p>
        </div>
      </div>

      <div className="mt-6">
        {activeTab === 'products' && <AdminProductsTab />}
        {activeTab === 'orders' && <AdminOrdersTab />}
        {activeTab === 'users' && isAdmin && <AdminUsersTab />}
        {activeTab === 'logs' && <AdminLogsTab />}
        {activeTab === 'trash' && isAdmin && <AdminTrashTab onCountChange={setTrashCount} />}
      </div>
    </div>
  );
}
