import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Filter, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { api } from '../api/client';
import { gsap } from 'gsap';
import { Flip } from 'gsap/Flip';
import { ProductCard } from '../components/ProductCard';
import { ProductCardSkeleton } from '../components/Skeletons';
import { CustomSelect } from '../components/CustomSelect';

const VERSIONS = ['1.16.5', '1.20.4', '1.21', '1.21.1', '1.21.11'];
const CORES = ['Paper', 'Purpur', 'Spigot', 'Fabric', 'Forge', 'NeoForge'];
const PAGE_SIZE = 12;

gsap.registerPlugin(Flip);

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [categoryError, setCategoryError] = useState(false);
  const grid = useRef(null);
  const oldLayout = useRef(null);
  const layoutAnimation = useRef(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const q = searchParams.get('q') || '';
  const category = searchParams.get('category') || '';
  const version = searchParams.get('version') || '';
  const core = searchParams.get('core') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const sort = searchParams.get('sort') || '';
  const requestedPage = Number(searchParams.get('page'));
  const pageParam = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  useLayoutEffect(() => {
    const cards = grid.current?.querySelectorAll('[data-flip-id]');
    const state = oldLayout.current;
    oldLayout.current = null;
    if (!cards?.length || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const enter = (elements) => gsap.from(elements, {
      opacity: 0, y: 12, duration: 0.26,
      stagger: { amount: 0.16 }, ease: 'power2.out', clearProps: 'opacity,transform',
    });
    layoutAnimation.current = state
      ? Flip.from(state, {
          targets: cards, duration: 0.44, ease: 'power2.inOut', prune: true, simple: true, onEnter: enter,
        })
      : enter(cards);
    return () => { layoutAnimation.current?.progress(1).kill(); };
  }, [products, pageParam]);

  useEffect(() => {
    let active = true;
    api.getCategories()
      .then((list) => { if (active) setCategories(list); })
      .catch(() => { if (active) setCategoryError(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .getProducts({ q, category, version, core, minPrice, maxPrice, sort })
      .then((list) => {
        if (!active) return;
        const cards = grid.current?.querySelectorAll('[data-flip-id]');
        layoutAnimation.current?.progress(1);
        if (cards?.length && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          oldLayout.current = Flip.getState(cards);
        }
        setProducts(list);
      })
      .catch(() => {
        if (active) {
          setProducts([]);
          setError('Не удалось загрузить каталог. Обновите страницу, чтобы повторить попытку.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [q, category, version, core, minPrice, maxPrice, sort]);

  const totalPages = Math.max(1, Math.ceil(products.length / PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, pageParam), totalPages);
  const visibleProducts = products.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    if (key !== 'page') {
      next.delete('page');
    }
    setSearchParams(next, { replace: true });
  };

  const goToPage = (nextPage) => {
    updateParam('page', nextPage > 1 ? String(nextPage) : '');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const resetFilters = () => {
    setSearchParams({}, { replace: true });
  };

  const activeFilterCount = [q, category, version, core, minPrice, maxPrice].filter(Boolean).length;

  const filtersContent = (
    <div className="space-y-5">
      <div>
        <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Категория
        </label>
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => updateParam('category', '')}
            className={`rounded-lg px-3 py-2 text-left text-sm transition-colors cursor-pointer ${
              category === ''
                ? 'bg-[var(--accent)] font-semibold text-[var(--accent-fg)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
            }`}
          >
            Все категории
          </button>
          {categoryError && <p role="status" className="px-3 py-1 text-xs text-[var(--text-secondary)]">Категории временно недоступны</p>}
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => updateParam('category', cat.slug)}
              className={`rounded-lg px-3 py-2 text-left text-sm transition-colors cursor-pointer ${
                category === cat.slug
                  ? 'bg-[var(--accent)] font-semibold text-[var(--accent-fg)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Версия Minecraft
        </label>
        <div className="flex flex-wrap gap-2">
          {VERSIONS.map((ver) => {
            const active = version === ver;
            return (
              <button
                key={ver}
                type="button"
                onClick={() => updateParam('version', active ? '' : ver)}
                className={`font-mono-tech rounded-lg border px-2.5 py-1 text-xs transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent)] font-semibold text-[var(--accent-fg)]'
                    : 'border-[var(--border)] bg-[var(--bg-canvas)]/60 text-[var(--text-secondary)] hover:border-[var(--border-hover)]'
                }`}
              >
                {ver}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Ядро сервера
        </label>
        <div className="flex flex-wrap gap-2">
          {CORES.map((c) => {
            const active = core === c;
            return (
              <button
                key={c}
                type="button"
                onClick={() => updateParam('core', active ? '' : c)}
                className={`font-mono-tech rounded-lg border px-2.5 py-1 text-xs transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent)] font-semibold text-[var(--accent-fg)]'
                    : 'border-[var(--border)] bg-[var(--bg-canvas)]/60 text-[var(--text-secondary)] hover:border-[var(--border-hover)]'
                }`}
              >
                {c}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Цена, ₽
        </label>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            placeholder="От"
            value={minPrice}
            onChange={(e) => updateParam('minPrice', e.target.value)}
            className="ui-input font-mono-tech w-full rounded-xl px-3 py-2 text-sm"
          />
          <input
            type="number"
            min="0"
            placeholder="До"
            value={maxPrice}
            onChange={(e) => updateParam('maxPrice', e.target.value)}
            className="ui-input font-mono-tech w-full rounded-xl px-3 py-2 text-sm"
          />
        </div>
      </div>

      {activeFilterCount > 0 && (
        <button
          type="button"
          onClick={resetFilters}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-hover)] cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Сбросить фильтры ({activeFilterCount})
        </button>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border)] pb-6 md:flex-row md:items-end">
        <div>
          <span className="font-mono-tech text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Каталог Точка
          </span>
          <h1 className="font-display mt-1 text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            Цифровые товары для Minecraft
          </h1>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={q}
              onChange={(e) => updateParam('q', e.target.value)}
              placeholder="Поиск по названию..."
              className="ui-input glass-panel w-full rounded-xl py-2 pl-9 pr-3 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center sm:gap-3">
            <CustomSelect
              value={sort}
              onChange={(val) => updateParam('sort', val)}
              ariaLabel="Сортировка"
              className="w-full sm:w-auto"
              options={[
                { value: '', label: 'По умолчанию' },
                { value: 'price_asc', label: 'Сначала дешевле' },
                { value: 'price_desc', label: 'Сначала дороже' },
                { value: 'newest', label: 'Сначала новинки' },
              ]}
            />

            <button
              type="button"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              aria-expanded={mobileFiltersOpen}
              className="glass-panel inline-flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-[var(--text-primary)] lg:hidden cursor-pointer"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Фильтры
              {activeFilterCount > 0 && (
                <span className="font-mono-tech rounded bg-[var(--accent)] px-1.5 text-xs font-bold text-[var(--accent-fg)]">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {mobileFiltersOpen && (
        <div className="glass-panel mt-4 rounded-xl p-4 lg:hidden">
          <div className="mb-3 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
              <Filter className="h-4 w-4" />
              Фильтры
            </span>
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              aria-label="Закрыть фильтры"
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {filtersContent}
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="glass-panel sticky top-24 rounded-2xl p-5">
            <div className="mb-4 flex items-center gap-2 border-b border-[var(--border)] pb-3 text-sm font-bold text-[var(--text-primary)]">
              <Filter className="h-4 w-4" />
              Параметры подбора
            </div>
            {filtersContent}
          </div>
        </aside>

        <div aria-busy={loading} className="lg:col-span-9">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
            <span>
              Найдено товаров:{' '}
              <strong className="font-mono-tech text-[var(--text-primary)]">{products.length}</strong>
            </span>
            {totalPages > 1 && (
              <span className="font-mono-tech text-[var(--text-muted)]">
                Страница {currentPage} из {totalPages}
              </span>
            )}
          </div>

          {activeFilterCount > 0 && (
            <div className="mb-4 flex flex-wrap items-center gap-2">
              {q && (
                <button
                  type="button"
                  onClick={() => updateParam('q', '')}
                  className="glass-panel inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs text-[var(--text-primary)] hover:border-[var(--border-hover)] cursor-pointer"
                >
                  Поиск: «{q}»
                  <X className="h-3 w-3 text-[var(--text-muted)]" />
                </button>
              )}
              {category && (
                <button
                  type="button"
                  onClick={() => updateParam('category', '')}
                  className="glass-panel inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs text-[var(--text-primary)] hover:border-[var(--border-hover)] cursor-pointer"
                >
                  Категория: {categories.find((c) => c.slug === category)?.name || category}
                  <X className="h-3 w-3 text-[var(--text-muted)]" />
                </button>
              )}
              {version && (
                <button
                  type="button"
                  onClick={() => updateParam('version', '')}
                  className="glass-panel font-mono-tech inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs text-[var(--text-primary)] hover:border-[var(--border-hover)] cursor-pointer"
                >
                  MC {version}
                  <X className="h-3 w-3 text-[var(--text-muted)]" />
                </button>
              )}
              {core && (
                <button
                  type="button"
                  onClick={() => updateParam('core', '')}
                  className="glass-panel font-mono-tech inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs text-[var(--text-primary)] hover:border-[var(--border-hover)] cursor-pointer"
                >
                  {core}
                  <X className="h-3 w-3 text-[var(--text-muted)]" />
                </button>
              )}
              {(minPrice || maxPrice) && (
                <button
                  type="button"
                  onClick={() => {
                    const next = new URLSearchParams(searchParams);
                    next.delete('minPrice');
                    next.delete('maxPrice');
                    next.delete('page');
                    setSearchParams(next, { replace: true });
                  }}
                  className="glass-panel font-mono-tech inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs text-[var(--text-primary)] hover:border-[var(--border-hover)] cursor-pointer"
                >
                  Цена: {minPrice || '0'}–{maxPrice || '∞'} ₽
                  <X className="h-3 w-3 text-[var(--text-muted)]" />
                </button>
              )}
            </div>
          )}

          {error ? (
            <p role="alert" className="glass-panel rounded-xl p-5 text-sm text-[var(--text-secondary)]">{error}</p>
          ) : loading && products.length === 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <ProductCardSkeleton key={n} />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="glass-panel rounded-xl p-12 text-center">
              <p className="text-base font-semibold text-[var(--text-primary)]">
                По выбранным параметрам товары не найдены
              </p>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Попробуйте изменить поисковый запрос или сбросить активные фильтры.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                Сбросить фильтры
              </button>
            </div>
          ) : (
            <>
              <div ref={grid} className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {visibleProducts.map((product) => (
                  <div key={product.id} data-flip-id={`catalog-${product.id}`} className="grid min-w-0">
                    <ProductCard product={product} />
                  </div>
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-8 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => goToPage(currentPage - 1)}
                    aria-label="Предыдущая страница"
                    className="glass-panel inline-flex h-9 items-center gap-1 rounded-xl px-2.5 text-xs font-medium text-[var(--text-primary)] disabled:opacity-40 sm:px-3 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span className="hidden sm:inline">Назад</span>
                  </button>

                  {(() => {
                    const pages = Array.from({ length: totalPages }, (_, idx) => idx + 1);
                    const compact =
                      totalPages <= 5
                        ? pages
                        : pages.filter(
                            (p) => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1,
                          );
                    const items = [];
                    compact.forEach((pageNum, idx) => {
                      if (idx > 0 && pageNum - compact[idx - 1] > 1) {
                        items.push(
                          <span
                            key={`gap-${pageNum}`}
                            className="font-mono-tech px-1 text-xs text-[var(--text-muted)]"
                          >
                            …
                          </span>,
                        );
                      }
                      items.push(
                        <button
                          key={pageNum}
                          type="button"
                          onClick={() => goToPage(pageNum)}
                          className={`font-mono-tech inline-flex h-9 min-w-9 items-center justify-center rounded-xl px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                            pageNum === currentPage
                              ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                              : 'glass-panel text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {pageNum}
                        </button>,
                      );
                    });
                    return items;
                  })()}

                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => goToPage(currentPage + 1)}
                    aria-label="Следующая страница"
                    className="glass-panel inline-flex h-9 items-center gap-1 rounded-xl px-2.5 text-xs font-medium text-[var(--text-primary)] disabled:opacity-40 sm:px-3 cursor-pointer"
                  >
                    <span className="hidden sm:inline">Вперёд</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
