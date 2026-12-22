import { useEffect, useState } from 'react';
import { History, RefreshCw, Search } from 'lucide-react';
import { api } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/format';
import { AdminTableSkeleton } from '../Skeletons';
import { CustomSelect } from '../CustomSelect';

const ENTITY_META = {
  product: { label: 'Товар', className: 'border-sky-600/35 bg-sky-500/12 text-sky-700 dark:text-sky-300' },
  order: { label: 'Заказ', className: 'border-amber-600/35 bg-amber-500/12 text-amber-800 dark:text-amber-300' },
  user: { label: 'Пользователь', className: 'border-emerald-600/35 bg-emerald-500/12 text-emerald-800 dark:text-emerald-300' },
};

const ACTION_LABELS = {
  create: 'Создание',
  update: 'Изменение',
  hide: 'Скрытие',
  show: 'Показ',
  status: 'Статус',
  role: 'Роль',
  block: 'Блокировка',
  unblock: 'Разблокировка',
  delete: 'В корзину',
  restore: 'Восстановление',
  permanent_delete: 'Удаление',
};

export function AdminLogsTab() {
  const { showToast } = useToast();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [entityFilter, setEntityFilter] = useState('all');

  const loadLogs = () => {
    setLoading(true);
    api
      .getAdminLogs({ entity_type: entityFilter, q: search })
      .then(setLogs)
      .catch(() => showToast('Не удалось загрузить историю действий', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadLogs();
  }, [entityFilter]);

  const filtered = search.trim()
    ? logs.filter((item) => {
        const needle = search.trim().toLowerCase();
        return (
          (item.actor_name || '').toLowerCase().includes(needle) ||
          (item.details || '').toLowerCase().includes(needle) ||
          (ACTION_LABELS[item.action] || item.action || '').toLowerCase().includes(needle)
        );
      })
    : logs;

  return (
    <div>
      <div className="glass-panel mb-4 flex flex-col items-stretch justify-between gap-3 rounded-2xl p-3.5 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)] sm:text-lg">
            История действий
          </h2>
          <span className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs text-[var(--text-secondary)]">
            Записей:{' '}
            <strong className="font-mono-tech text-[var(--text-primary)]">{filtered.length}</strong>
          </span>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск по действию или автору..."
              aria-label="Поиск по истории"
              className="ui-input w-full rounded-xl py-1.5 pl-8 pr-3 text-xs sm:text-sm"
            />
          </div>
          <CustomSelect
            size="sm"
            value={entityFilter}
            onChange={setEntityFilter}
            ariaLabel="Фильтр типа сущности"
            options={[
              { value: 'all', label: 'Все разделы' },
              { value: 'product', label: 'Товары' },
              { value: 'order', label: 'Заказы' },
              { value: 'user', label: 'Пользователи' },
            ]}
          />
        </div>

        <button
          type="button"
          onClick={loadLogs}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-hover)] cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Обновить
        </button>
      </div>

      {loading ? (
        <AdminTableSkeleton rows={5} />
      ) : filtered.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center text-sm text-[var(--text-secondary)]">
          <History className="mx-auto mb-2 h-6 w-6 text-[var(--text-muted)]" />
          Записей в истории пока нет.
        </div>
      ) : (
        <div className="glass-panel overflow-x-auto rounded-2xl">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-[var(--border)] bg-[var(--bg-elevated)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              <tr>
                <th className="px-4 py-3.5">Время</th>
                <th className="px-4 py-3.5">Админ</th>
                <th className="px-4 py-3.5">Раздел</th>
                <th className="px-4 py-3.5">Действие</th>
                <th className="px-4 py-3.5">Описание</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filtered.map((item) => {
                const entity = ENTITY_META[item.entity_type] || {
                  label: item.entity_type,
                  className: 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]',
                };
                return (
                  <tr key={item.id} className="transition-colors hover:bg-[var(--bg-elevated)]/45">
                    <td className="font-mono-tech whitespace-nowrap px-4 py-3 text-xs text-[var(--text-muted)]">
                      {formatDate(item.created_at)}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-[var(--text-primary)]">
                      {item.actor_name}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${entity.className}`}>
                        {entity.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-[var(--text-secondary)]">
                      {ACTION_LABELS[item.action] || item.action}
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--text-primary)]">
                      {item.details}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
