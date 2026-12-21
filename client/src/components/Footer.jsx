import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from './Logo';
import { useScrollReveal } from '../hooks/useScrollReveal';

export function Footer() {
  const footerRef = useRef(null);
  useScrollReveal(footerRef, 0);

  return (
    <footer ref={footerRef} className="glass-panel border-x-0 border-b-0">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div data-reveal className="grid gap-8 sm:grid-cols-2 md:grid-cols-4">
          <div data-reveal-item className="sm:col-span-2">
            <Logo />
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
              Маркетплейс цифровых товаров для серверов и клиентов Minecraft. Готовые сборки,
              оптимизированные плагины, авторские карты и ресурспаки с моментальной
              автоматической выдачей.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="font-mono-tech rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)]">
                СБП · Банковские карты · Долями
              </span>
              <span className="font-mono-tech rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)]">
                Minecraft 1.16.5 — 1.21.11
              </span>
            </div>
          </div>

          <div>
            <h3 className="font-mono-tech text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Каталог
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/catalog?category=builds" className="text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]">
                  Сборки серверов
                </Link>
              </li>
              <li>
                <Link to="/catalog?category=plugins" className="text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]">
                  Плагины
                </Link>
              </li>
              <li>
                <Link to="/catalog?category=maps" className="text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]">
                  Карты и спавны
                </Link>
              </li>
              <li>
                <Link to="/catalog?category=resourcepacks" className="text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]">
                  Ресурспаки
                </Link>
              </li>
              <li>
                <Link to="/catalog?category=mods" className="text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]">
                  Моды
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-mono-tech text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Покупателям
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/catalog" className="text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]">
                  Весь каталог
                </Link>
              </li>
              <li>
                <Link to="/cart" className="text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]">
                  Корзина
                </Link>
              </li>
              <li>
                <Link to="/orders" className="text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]">
                  Мои заказы
                </Link>
              </li>
              <li>
                <Link to="/login" className="text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]">
                  Личный кабинет
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-[var(--border)] pt-6 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center">
          <p>© 2026 Точка. Все права защищены.</p>
          <span className="font-mono-tech inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg-canvas)]/70 px-3 py-1 text-[11px] text-[var(--text-secondary)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />
            Автоматическая выдача 24/7 · СБП
          </span>
        </div>
      </div>
    </footer>
  );
}
