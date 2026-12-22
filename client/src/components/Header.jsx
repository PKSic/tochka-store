import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LogOut,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  ShoppingCart,
  Snowflake,
  Sun,
  User,
  X,
} from 'lucide-react';
import { Logo } from './Logo';
import { useTheme } from '../context/ThemeContext';
import { useSnow } from '../context/SnowContext';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

export function Header() {
  const { theme, toggleTheme } = useTheme();
  const { snowEnabled, toggleSnow } = useSnow();
  const { totalCount } = useCart();
  const previousTotal = useRef(totalCount);
  const [cartPulse, setCartPulse] = useState(0);
  useEffect(() => {
    if (totalCount > previousTotal.current) setCartPulse((pulse) => pulse + 1);
    previousTotal.current = totalCount;
  }, [totalCount]);
  const { user, isAuthenticated, isStaff, logout } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const navRef = useRef(null);
  const hasMeasuredRef = useRef(false);
  const [pillStyle, setPillStyle] = useState({
    left: 0,
    width: 0,
    visible: false,
    animate: false,
  });

  const measureActivePill = (allowAnimate) => {
    const nav = navRef.current;
    if (!nav) return;
    const activeEl = nav.querySelector('[aria-current="page"]');
    if (!activeEl || activeEl.offsetWidth === 0) {
      setPillStyle((prev) => (prev.visible ? { ...prev, visible: false, animate: allowAnimate } : prev));
      return;
    }

    const left = activeEl.offsetLeft;
    const width = activeEl.offsetWidth;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const animate = allowAnimate && hasMeasuredRef.current && !reducedMotion;

    setPillStyle({ left, width, visible: true, animate });
    hasMeasuredRef.current = true;
  };

  useLayoutEffect(() => {
    measureActivePill(true);
  }, [pathname, isAuthenticated, isStaff]);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return undefined;

    let lastWidth = nav.offsetWidth;
    const observer = new ResizeObserver(() => {
      if (nav.offsetWidth === lastWidth) return;
      lastWidth = nav.offsetWidth;
      measureActivePill(false);
    });
    observer.observe(nav);

    const handleResize = () => {
      lastWidth = nav.offsetWidth;
      measureActivePill(false);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen]);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setMobileOpen(false);
    navigate(trimmed ? `/catalog?q=${encodeURIComponent(trimmed)}` : '/catalog');
  };

  const navLinkClass = ({ isActive }) =>
    `relative z-10 whitespace-nowrap px-2.5 xl:px-3 py-1.5 rounded-full text-sm font-medium transition-colors duration-200 ${
      isActive
        ? 'text-[var(--accent-fg)]'
        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
    }`;

  const mobileNavLinkClass = ({ isActive }) =>
    `flex min-h-[44px] items-center whitespace-nowrap px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
      isActive
        ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-semibold'
        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
    }`;

  return (
    <header data-site-header className="glass-panel sticky top-0 z-50 border-x-0 border-t-0">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-4 xl:gap-6">
          <Link to="/" onClick={() => setMobileOpen(false)} aria-label="Точка — На главную">
            <Logo />
          </Link>

          <nav
            ref={navRef}
            className="relative hidden lg:flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--bg-canvas)]/55 p-1"
            aria-label="Основная навигация"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1 bottom-1 left-0 z-0 rounded-full bg-[var(--accent)] will-change-transform"
              style={{
                width: pillStyle.width,
                transform: `translate3d(${pillStyle.left}px, 0, 0)`,
                opacity: pillStyle.visible ? 1 : 0,
                transition: pillStyle.animate
                  ? 'transform 280ms cubic-bezier(0.23, 1, 0.32, 1), width 280ms cubic-bezier(0.23, 1, 0.32, 1), opacity 180ms ease'
                  : 'opacity 180ms ease',
              }}
            />
            <NavLink to="/" end className={navLinkClass}>
              Главная
            </NavLink>
            <NavLink to="/catalog" className={navLinkClass}>
              Каталог
            </NavLink>
            {isAuthenticated && (
              <NavLink to="/orders" className={navLinkClass}>
                Мои заказы
              </NavLink>
            )}
            {isStaff && (
              <NavLink to="/admin" className={navLinkClass}>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4" />
                  Админ-панель
                </span>
              </NavLink>
            )}
          </nav>
        </div>

        <form onSubmit={handleSearch} className="hidden xl:flex flex-1 min-w-[150px] max-w-[240px] items-center">
          <div className="relative w-full">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Поиск..."
              aria-label="Поиск товаров"
              className="ui-input w-full rounded-full py-1.5 pl-9 pr-7 text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Очистить поиск"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </form>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={toggleSnow}
            aria-label={snowEnabled ? 'Выключить снег на фоне' : 'Включить снег на фоне'}
            title={snowEnabled ? 'Выключить снег' : 'Включить снег'}
            aria-pressed={snowEnabled}
            className={`inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl border transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.96] cursor-pointer ${
              snowEnabled
                ? 'border-[var(--border-strong)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Snowflake className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}
            title={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
            className="inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition-[background-color,border-color,color,transform] duration-150 hover:border-[var(--border-hover)] hover:text-[var(--text-primary)] active:scale-[0.96] cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <div className="hidden lg:flex items-center gap-2">
            {isAuthenticated ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/profile"
                  title="Личный кабинет"
                  className="flex h-9 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-xs transition-[border-color,background-color] duration-150 hover:border-[var(--border-hover)]"
                >
                  <User className="h-3.5 w-3.5 text-[var(--text-primary)]" />
                  <span className="font-semibold text-[var(--text-primary)]">{user.username}</span>
                  <span className="font-mono-tech rounded-md border border-[var(--border)] bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] uppercase text-[var(--text-secondary)]">
                    {user.role}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  title="Выйти"
                  aria-label="Выйти из аккаунта"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition-[background-color,border-color,color,transform] duration-150 hover:border-[var(--border-hover)] hover:text-[var(--danger)] active:scale-[0.96] cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                title="Войти"
                aria-label="Войти в аккаунт"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-sm font-medium text-[var(--text-primary)] transition-[background-color,border-color,transform] duration-150 hover:border-[var(--border-hover)] active:scale-[0.97]"
              >
                <User className="h-4 w-4" />
                <span>Войти</span>
              </Link>
            )}
          </div>

          <Link
            to="/cart"
            aria-label="Корзина"
            className="inline-flex h-8 sm:h-9 items-center gap-1.5 sm:gap-2 rounded-xl bg-[var(--accent)] px-2.5 sm:px-3.5 text-sm font-semibold text-[var(--accent-fg)] transition-[background-color,transform] duration-150 hover:bg-[var(--accent-hover)] active:scale-[0.97]"
          >
            <ShoppingCart className="h-4 w-4" />
            <span className="hidden sm:inline">Корзина</span>
            <span key={cartPulse} className={`font-mono-tech inline-flex items-center justify-center rounded-md bg-[var(--accent-fg)]/15 px-1.5 py-0.5 text-[11px] font-bold ${cartPulse ? 'cart-feedback' : ''}`}>
              {totalCount}
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Закрыть меню' : 'Открыть меню'}
            aria-expanded={mobileOpen}
            className="inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-primary)] lg:hidden cursor-pointer"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <>
          <div
            className="fixed inset-x-0 bottom-0 top-16 z-30 bg-black/50 backdrop-blur-xs lg:hidden"
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-40 max-h-[calc(100svh-4rem)] overflow-y-auto border-t border-[var(--border)] bg-[var(--bg-surface)] px-4 py-4 modal-entrance lg:hidden">
            <form onSubmit={handleSearch} className="mb-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Поиск товаров..."
                  className="ui-input min-h-[44px] w-full rounded-xl py-2 pl-9 pr-3 text-sm"
                />
              </div>
            </form>

            <nav className="flex flex-col gap-1">
              <NavLink to="/" end className={mobileNavLinkClass} onClick={() => setMobileOpen(false)}>
                Главная
              </NavLink>
              <NavLink to="/catalog" className={mobileNavLinkClass} onClick={() => setMobileOpen(false)}>
                Каталог
              </NavLink>
              {isAuthenticated && (
                <NavLink to="/profile" className={mobileNavLinkClass} onClick={() => setMobileOpen(false)}>
                  Личный кабинет
                </NavLink>
              )}
              {isAuthenticated && (
                <NavLink to="/orders" className={mobileNavLinkClass} onClick={() => setMobileOpen(false)}>
                  Мои заказы
                </NavLink>
              )}
              {isStaff && (
                <NavLink to="/admin" className={mobileNavLinkClass} onClick={() => setMobileOpen(false)}>
                  Админ-панель
                </NavLink>
              )}
            </nav>

            <div className="mt-3 border-t border-[var(--border)] pt-3">
              {isAuthenticated ? (
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 text-sm">
                    <span className="font-medium text-[var(--text-primary)]">{user.username}</span>{' '}
                    <span className="font-mono-tech text-xs text-[var(--text-secondary)]">
                      ({user.role})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setMobileOpen(false);
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border)] px-3 py-1.5 text-xs font-medium text-[var(--danger)] cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Выйти
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-[var(--accent)] py-2 text-center text-sm font-semibold text-[var(--accent-fg)]"
                  >
                    Войти
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-[var(--border)] py-2 text-center text-sm font-medium text-[var(--text-primary)]"
                  >
                    Регистрация
                  </Link>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </header>
  );
}
