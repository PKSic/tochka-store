import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <div className="glass-panel rounded-2xl border-[var(--border-strong)] p-10">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-primary)]">
          <Compass className="h-6 w-6" />
        </div>
        <p className="font-mono-tech mt-4 text-xs font-semibold uppercase tracking-widest text-[var(--text-muted)]">
          Ошибка 404
        </p>
        <h1 className="font-display mt-2 text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
          Страница не найдена
        </h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Проверьте адрес ссылки или вернитесь в каталог товаров Точка.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to="/"
            className="rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-[background-color,transform] duration-150 hover:bg-[var(--accent-hover)] active:scale-[0.97]"
          >
            На главную
          </Link>
          <Link
            to="/catalog"
            className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-5 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-[border-color,transform] duration-150 hover:border-[var(--border-hover)] active:scale-[0.97]"
          >
            Каталог
          </Link>
        </div>
      </div>
    </div>
  );
}
