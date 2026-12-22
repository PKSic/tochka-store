import { useEffect, useState } from 'react';
import { Ban, CheckCircle2, Search, Trash2 } from 'lucide-react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDate, ROLE_META } from '../../utils/format';
import { AdminTableSkeleton } from '../Skeletons';
import { CustomSelect } from '../CustomSelect';

export function AdminUsersTab() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [accessFilter, setAccessFilter] = useState('all');

  useEffect(() => {
    setLoading(true);
    api
      .getUsers()
      .then(setUsers)
      .catch(() => showToast('Не удалось загрузить пользователей', 'error'))
      .finally(() => setLoading(false));
  }, []);

  const handleRoleChange = async (userId, nextRole) => {
    try {
      const updated = await api.updateUserRole(userId, nextRole);
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: updated.role, role_id: updated.role_id } : u))
      );
      showToast(`Роль пользователя ${updated.username} обновлена`);
    } catch (err) {
      showToast(err.message || 'Не удалось изменить роль', 'error');
    }
  };

  const handleToggleBlock = async (targetUser) => {
    const nextBlocked = !targetUser.is_blocked;
    try {
      const updated = await api.toggleUserBlock(targetUser.id, nextBlocked);
      setUsers((prev) =>
        prev.map((u) => (u.id === targetUser.id ? { ...u, is_blocked: updated.is_blocked } : u))
      );
      showToast(
        nextBlocked
          ? `Пользователь ${updated.username} заблокирован`
          : `Пользователь ${updated.username} разблокирован`
      );
    } catch (err) {
      showToast(err.message || 'Не удалось обновить статус блокировки', 'error');
    }
  };

  const handleDeleteUser = async (targetUser) => {
    if (!window.confirm(`Переместить пользователя «${targetUser.username}» в корзину?`)) return;
    try {
      await api.deleteUser(targetUser.id);
      setUsers((prev) => prev.filter((u) => u.id !== targetUser.id));
      showToast(`Пользователь ${targetUser.username} перемещён в корзину`);
    } catch (err) {
      showToast(err.message || 'Не удалось удалить пользователя', 'error');
    }
  };

  if (loading) {
    return <AdminTableSkeleton rows={3} />;
  }

  const normalizedSearch = search.trim().toLowerCase();
  const filteredUsers = users.filter((u) => {
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    const matchesAccess =
      accessFilter === 'all' ||
      (accessFilter === 'blocked' ? Boolean(u.is_blocked) : !u.is_blocked);
    if (!matchesRole || !matchesAccess) return false;
    if (!normalizedSearch) return true;
    return (
      (u.username || '').toLowerCase().includes(normalizedSearch) ||
      (u.email || '').toLowerCase().includes(normalizedSearch) ||
      (u.role || '').toLowerCase().includes(normalizedSearch)
    );
  });

  return (
    <>
      <div className="glass-panel mb-4 flex flex-wrap items-center gap-2.5 rounded-2xl p-3.5 sm:gap-3">
        <h2 className="font-display text-base font-bold text-[var(--text-primary)] sm:text-lg">
          Пользователи
        </h2>
        <span className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs text-[var(--text-secondary)]">
          Пользователей:{' '}
          <strong className="font-mono-tech text-[var(--text-primary)]">{filteredUsers.length}</strong>
        </span>
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск пользователя..."
            aria-label="Поиск пользователя"
            className="ui-input w-full rounded-xl py-1.5 pl-8 pr-3 text-xs sm:text-sm"
          />
        </div>
        <CustomSelect
          size="sm"
          value={roleFilter}
          onChange={setRoleFilter}
          ariaLabel="Фильтр по роли"
          options={[
            { value: 'all', label: 'Все роли' },
            ...Object.entries(ROLE_META).map(([roleKey, meta]) => ({
              value: roleKey,
              label: meta.label,
            })),
          ]}
        />
        <CustomSelect
          size="sm"
          value={accessFilter}
          onChange={setAccessFilter}
          ariaLabel="Фильтр по доступу"
          options={[
            { value: 'all', label: 'Все статусы' },
            { value: 'active', label: 'Активные' },
            { value: 'blocked', label: 'Заблокированные' },
          ]}
        />
      </div>

      {filteredUsers.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center text-sm text-[var(--text-secondary)]">
          По запросу «{search.trim()}» пользователи не найдены.
        </div>
      ) : (
        <>
      <div className="space-y-3 md:hidden">
        {filteredUsers.map((u) => {
          const isSelf = u.id === currentUser?.id;
          return (
            <div key={u.id} className="glass-card rounded-2xl p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="font-mono-tech flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] text-xs font-bold uppercase text-[var(--text-primary)]">
                    {(u.username || '?').slice(0, 2)}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-semibold text-[var(--text-primary)]">
                        {u.username}
                      </span>
                      {isSelf && (
                        <span className="rounded-md border border-[var(--border-strong)] bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-primary)]">
                          Вы
                        </span>
                      )}
                      {u.is_blocked && (
                        <span className="rounded-md border border-red-500/40 bg-red-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-red-600 dark:text-red-300">
                          Заблокирован
                        </span>
                      )}
                    </div>
                    <div className="font-mono-tech truncate text-xs text-[var(--text-secondary)]">
                      {u.email}
                    </div>
                  </div>
                </div>
                <span className="font-mono-tech shrink-0 text-xs text-[var(--text-muted)]">
                  #{u.id}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--border)] pt-3">
                <CustomSelect
                  size="sm"
                  value={u.role}
                  disabled={isSelf}
                  onChange={(val) => handleRoleChange(u.id, val)}
                  ariaLabel={`Роль пользователя ${u.username}`}
                  options={Object.entries(ROLE_META).map(([roleKey, meta]) => ({
                    value: roleKey,
                    label: `${meta.label} (${roleKey})`,
                  }))}
                />
                {!isSelf && (
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleBlock(u)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        u.is_blocked
                          ? 'border-emerald-600/40 bg-emerald-500/12 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300'
                          : 'border-red-500/40 bg-red-500/12 text-red-700 hover:bg-red-500/20 dark:text-red-300'
                      }`}
                    >
                      {u.is_blocked ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Разблокировать
                        </>
                      ) : (
                        <>
                          <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                          Заблокировать
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteUser(u)}
                      title="Переместить в корзину"
                      aria-label={`Удалить ${u.username}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--danger)] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="glass-panel hidden overflow-x-auto rounded-2xl md:block">
      <table className="w-full min-w-[660px] text-left text-sm">
        <thead className="border-b border-[var(--border)] bg-[var(--bg-elevated)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          <tr>
            <th className="px-4 py-3.5">ID</th>
            <th className="px-4 py-3.5">Пользователь</th>
            <th className="px-4 py-3.5">Email</th>
            <th className="px-4 py-3.5">Дата регистрации</th>
            <th className="px-4 py-3.5">Роль</th>
            <th className="px-4 py-3.5">Доступ</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border)]">
          {filteredUsers.map((u) => {
            const isSelf = u.id === currentUser?.id;
            return (
              <tr
                key={u.id}
                className={`transition-colors hover:bg-[var(--bg-elevated)]/45 ${
                  u.is_blocked ? 'opacity-75' : ''
                }`}
              >
                <td className="font-mono-tech px-4 py-3.5 text-xs text-[var(--text-muted)]">
                  #{u.id}
                </td>
                <td className="px-4 py-3.5 font-medium text-[var(--text-primary)]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-tech flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] text-xs font-bold uppercase text-[var(--text-primary)]">
                      {(u.username || '?').slice(0, 2)}
                    </span>
                    <span>{u.username}</span>
                    {isSelf && (
                      <span className="rounded-md border border-[var(--border-strong)] bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-primary)]">
                        Вы
                      </span>
                    )}
                    {u.is_blocked && (
                      <span className="rounded-md border border-red-500/40 bg-red-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-red-600 dark:text-red-300">
                        Заблокирован
                      </span>
                    )}
                  </div>
                </td>
                <td className="font-mono-tech px-4 py-3.5 text-xs text-[var(--text-secondary)]">
                  {u.email}
                </td>
                <td className="font-mono-tech px-4 py-3.5 text-xs text-[var(--text-muted)]">
                  {formatDate(u.created_at)}
                </td>
                <td className="px-4 py-3.5">
                  <CustomSelect
                    size="sm"
                    value={u.role}
                    disabled={isSelf}
                    onChange={(val) => handleRoleChange(u.id, val)}
                    ariaLabel={`Роль пользователя ${u.username}`}
                    options={Object.entries(ROLE_META).map(([roleKey, meta]) => ({
                      value: roleKey,
                      label: `${meta.label} (${roleKey})`,
                    }))}
                  />
                </td>
                <td className="px-4 py-3.5">
                  {isSelf ? (
                    <span className="text-xs text-[var(--text-muted)]">—</span>
                  ) : (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleToggleBlock(u)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                          u.is_blocked
                            ? 'border-emerald-600/40 bg-emerald-500/12 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300'
                            : 'border-red-500/40 bg-red-500/12 text-red-700 hover:bg-red-500/20 dark:text-red-300'
                        }`}
                      >
                        {u.is_blocked ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Разблокировать
                          </>
                        ) : (
                          <>
                            <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                            Заблокировать
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteUser(u)}
                        title="Переместить в корзину"
                        aria-label={`Удалить ${u.username}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-hover)] hover:text-[var(--danger)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      </div>
        </>
      )}
    </>
  );
}
