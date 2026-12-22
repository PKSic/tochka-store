import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, EyeOff, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatPrice } from '../../utils/format';
import { AdminTableSkeleton } from '../Skeletons';
import { CustomSelect } from '../CustomSelect';
import { ProductFormModal } from './ProductFormModal';

const ADMIN_PAGE_SIZE = 15;

export function AdminProductsTab() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const loadData = () => {
    setLoading(true);
    Promise.all([
      api.getProducts({ includeInactive: true }),
      api.getCategories(),
    ])
      .then(([prods, cats]) => {
        setProducts(prods);
        setCategories(cats);
      })
      .catch(() => showToast('Не удалось загрузить товары', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const filtered = products.filter((p) => {
    const matchesSearch = !search.trim() || p.title.toLowerCase().includes(search.trim().toLowerCase());
    const matchesVisibility =
      visibilityFilter === 'all' ||
      (visibilityFilter === 'active' ? Boolean(p.is_active) : !p.is_active);
    return matchesSearch && matchesVisibility;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / ADMIN_PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice(
    (currentPage - 1) * ADMIN_PAGE_SIZE,
    currentPage * ADMIN_PAGE_SIZE
  );

  const handleSave = async (payload) => {
    if (editingProduct) {
      await api.updateProduct(editingProduct.id, payload);
      showToast('Товар обновлён');
    } else {
      await api.createProduct(payload);
      showToast('Товар добавлен');
    }
    setModalOpen(false);
    setEditingProduct(null);
    loadData();
  };

  const handleToggleVisibility = async (product) => {
    const nextActive = !product.is_active;
    try {
      await api.toggleProductVisibility(product.id, nextActive);
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, is_active: nextActive } : p))
      );
      showToast(nextActive ? `Товар «${product.title}» показан` : `Товар «${product.title}» скрыт`);
    } catch (err) {
      showToast(err.message || 'Не удалось изменить видимость', 'error');
    }
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`Переместить товар «${product.title}» в корзину?`)) return;
    try {
      await api.deleteProduct(product.id);
      showToast('Товар перемещён в корзину');
      loadData();
    } catch (err) {
      showToast(err.message || 'Ошибка удаления', 'error');
    }
  };

  return (
    <div>
      <div className="glass-panel mb-4 flex flex-col items-stretch justify-between gap-3 rounded-2xl p-3.5 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)] sm:text-lg">
            Товары
          </h2>
          <span className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs text-[var(--text-secondary)]">
            {loading ? (
              'Загрузка...'
            ) : (
              <>
                Позиций:{' '}
                <strong className="font-mono-tech text-[var(--text-primary)]">{filtered.length}</strong>
              </>
            )}
          </span>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Поиск товара..."
              aria-label="Поиск товара"
              className="ui-input w-full rounded-xl py-2 pl-8 pr-3 text-xs sm:py-1.5"
            />
          </div>
          <CustomSelect
            size="sm"
            value={visibilityFilter}
            onChange={(val) => {
              setVisibilityFilter(val);
              setPage(1);
            }}
            ariaLabel="Фильтр видимости товаров"
            options={[
              { value: 'all', label: 'Все товары' },
              { value: 'active', label: 'Активные' },
              { value: 'hidden', label: 'Скрытые' },
            ]}
          />
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingProduct(null);
            setModalOpen(true);
          }}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-bold text-[var(--accent-fg)] transition-[background-color,transform] duration-150 hover:bg-[var(--accent-hover)] active:scale-[0.97] sm:w-auto sm:py-2 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Добавить товар
        </button>
      </div>

      {loading ? (
        <AdminTableSkeleton rows={6} />
      ) : visible.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center text-sm text-[var(--text-secondary)]">
          По запросу «{search}» товары не найдены.
        </div>
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {visible.map((product) => (
              <div key={product.id} className="glass-card rounded-2xl p-3.5">
                <div className="flex items-start gap-3">
                  <img
                    src={product.image_url}
                    alt={product.title}
                    className="h-14 w-20 shrink-0 rounded-lg border border-[var(--border)] object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="line-clamp-2 text-sm font-semibold text-[var(--text-primary)]">
                      {product.title}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                      <span className="font-mono-tech">#{product.id}</span>
                      <span>·</span>
                      <span>{product.category_name}</span>
                      <span>·</span>
                      <span className="font-mono-tech">{product.mc_versions}</span>
                      {product.keys_left !== null && product.keys_left !== undefined && (
                        <>
                          <span>·</span>
                          <span className="font-mono-tech text-[var(--text-primary)]">
                            Ключи: {product.keys_left}/{product.keys_total ?? product.keys_left}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tech text-sm font-bold text-[var(--text-primary)]">
                      {formatPrice(product.price)}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                        product.is_active
                          ? 'border-[var(--border-strong)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                          : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          product.is_active ? 'bg-[var(--accent)]' : 'bg-[var(--text-muted)]'
                        }`}
                        aria-hidden="true"
                      />
                      {product.is_active ? 'Активен' : 'Скрыт'}
                    </span>
                  </div>

                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleVisibility(product)}
                      title={product.is_active ? 'Скрыть товар' : 'Показать товар'}
                      aria-label={product.is_active ? `Скрыть ${product.title}` : `Показать ${product.title}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] active:scale-[0.95] cursor-pointer"
                    >
                      {product.is_active ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProduct(product);
                        setModalOpen(true);
                      }}
                      aria-label={`Редактировать ${product.title}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] active:scale-[0.95] cursor-pointer"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => handleDelete(product)}
                        aria-label={`Удалить ${product.title}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--danger)] active:scale-[0.95] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="glass-panel hidden overflow-x-auto rounded-2xl md:block">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="border-b border-[var(--border)] bg-[var(--bg-elevated)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-3.5">Товар</th>
                  <th className="px-4 py-3.5">Категория</th>
                  <th className="px-4 py-3.5">Версия / Ядро</th>
                  <th className="px-4 py-3.5">Цена</th>
                  <th className="px-4 py-3.5">Статус</th>
                  <th className="px-4 py-3.5 text-right">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {visible.map((product) => (
                  <tr key={product.id} className="transition-colors hover:bg-[var(--bg-elevated)]/45">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={product.image_url}
                          alt={product.title}
                          className="h-11 w-16 shrink-0 rounded-lg border border-[var(--border)] object-cover"
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-[var(--text-primary)]">{product.title}</div>
                          <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[11px] text-[var(--text-muted)]">
                            <span>ID #{product.id}</span>
                            {product.keys_left !== null && product.keys_left !== undefined && (
                              <span className="rounded border border-[var(--border)] bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] text-[var(--text-primary)]">
                                Ключи: {product.keys_left}/{product.keys_total ?? product.keys_left}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-0.5 text-xs text-[var(--text-secondary)]">
                        {product.category_name}
                      </span>
                    </td>
                    <td className="font-mono-tech px-4 py-3 text-xs text-[var(--text-secondary)]">
                      {product.mc_versions} · {product.server_core}
                    </td>
                    <td className="font-mono-tech whitespace-nowrap px-4 py-3 font-semibold text-[var(--text-primary)]">
                      {formatPrice(product.price)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          product.is_active
                            ? 'border-[var(--border-strong)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                            : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            product.is_active ? 'bg-[var(--accent)]' : 'bg-[var(--text-muted)]'
                          }`}
                          aria-hidden="true"
                        />
                        {product.is_active ? 'Активен' : 'Скрыт'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleVisibility(product)}
                          title={product.is_active ? 'Скрыть товар' : 'Показать товар'}
                          aria-label={product.is_active ? `Скрыть ${product.title}` : `Показать ${product.title}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition-[border-color,color,transform] duration-150 hover:border-[var(--border-hover)] hover:text-[var(--text-primary)] active:scale-[0.95] cursor-pointer"
                        >
                          {product.is_active ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProduct(product);
                            setModalOpen(true);
                          }}
                          aria-label={`Редактировать ${product.title}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition-[border-color,color,transform] duration-150 hover:border-[var(--border-hover)] hover:text-[var(--text-primary)] active:scale-[0.95] cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => handleDelete(product)}
                            aria-label={`Удалить ${product.title}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition-[border-color,color,transform] duration-150 hover:border-[var(--border-hover)] hover:text-[var(--danger)] active:scale-[0.95] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span className="font-mono-tech">
                Страница {currentPage} из {totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="glass-panel inline-flex h-8 items-center gap-1 rounded-lg px-2.5 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Назад
                </button>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="glass-panel inline-flex h-8 items-center gap-1 rounded-lg px-2.5 disabled:opacity-40 cursor-pointer"
                >
                  Вперёд
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {modalOpen && (
        <ProductFormModal
          product={editingProduct}
          categories={categories}
          onClose={() => {
            setModalOpen(false);
            setEditingProduct(null);
          }}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
