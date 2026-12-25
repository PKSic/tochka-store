import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Blocks,
  Box,
  ChevronDown,
  Cpu,
  CreditCard,
  Download,
  Map as MapIcon,
  Paintbrush,
  Puzzle,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
import { api } from '../api/client';
import { HomeHero } from '../components/HomeHero';
import { useScrollReveal } from '../hooks/useScrollReveal';
import { ProductCard } from '../components/ProductCard';
import { ProductCardSkeleton } from '../components/Skeletons';

const CATEGORY_ICONS = {
  builds: Box,
  plugins: Cpu,
  maps: MapIcon,
  resourcepacks: Paintbrush,
  mods: Puzzle,
};

const CATEGORY_DESCRIPTIONS = {
  builds: 'Готовые серверные ядра с режимами и правами',
  plugins: 'Лёгкие модули для Paper и Spigot',
  maps: 'Авторские спавны, хабы и PvP-арены',
  resourcepacks: '3D-модели, UI и текстуры 32×32',
  mods: 'Моды для Fabric, Forge и NeoForge',
};

const PROCESS_STEPS = [
  {
    num: '01',
    icon: Search,
    title: 'Выбор решения',
    desc: 'Подберите сборку, плагин, карту или ресурспак по версии Minecraft и ядру сервера.',
  },
  {
    num: '02',
    icon: QrCode,
    title: 'Удобная оплата',
    desc: 'Оплатите заказ по СБП (QR), банковской картой или Долями за несколько секунд.',
  },
  {
    num: '03',
    icon: Download,
    title: 'Мгновенный архив',
    desc: 'Сразу после подтверждения файлы и инструкция появляются в разделе «Мои заказы».',
  },
  {
    num: '04',
    icon: RefreshCw,
    title: 'Поддержка и апдейты',
    desc: 'Все патчи под свежие версии Paper, Purpur и Fabric доступны в личном кабинете.',
  },
];

const STANDARD_METRICS = [
  { value: '116+', label: 'Проверенных продуктов в каталоге' },
  { value: '1.16.5 — 1.21.11', label: 'Поддерживаемые версии Minecraft' },
  { value: '< 2 мин', label: 'Среднее время выдачи заказа' },
  { value: '20 TPS', label: 'Стабильность под нагрузкой' },
];

const STANDARD_ADVANTAGES = [
  {
    icon: ShieldCheck,
    title: 'Чистые конфиги и оптимизация',
    desc: 'Сборки и плагины протестированы на утечки памяти, конфликты прав LuckPerms и работу под высоким онлайном.',
  },
  {
    icon: CreditCard,
    title: 'Гибкая оплата и доступ 24/7',
    desc: 'Поддержка СБП QR, карт МИР/Visa/Mastercard и оплаты Долями. Автоматическая выдача архивов в любое время суток.',
  },
];

const OWNER_REVIEWS = [
  {
    name: 'Дмитрий К.',
    role: 'Anarchy SMP · 180+ онлайн',
    text: 'Поставили AnarchyCore v2.4 перед вайпом — запуск занял 20 минут. Конфиги чистые, TPS держится ровно 20 даже на ивентах.',
    product: 'AnarchyCore v2.4',
  },
  {
    name: 'Артём В.',
    role: 'Etheria Network · Тех. админ',
    text: 'Брали спавн и VaultAuction Pro. Без мусорных зависимостей, перевод аккуратный, архив пришёл сразу после СБП.',
    product: 'VaultAuction Pro',
  },
  {
    name: 'Максим С.',
    role: 'Create Project · Основатель',
    text: 'Vanilla+ Create SMP сэкономил нам пару недель балансировки модов и прав. Игроки сразу оценили оптимизацию.',
    product: 'Vanilla+ Create SMP',
  },
];

const HOME_FAQS = [
  {
    q: 'Как быстро приходит архив после оплаты?',
    a: 'Сразу после подтверждения заказ появляется в «Моих заказах» со ссылкой на архив и инструкцией.',
  },
  {
    q: 'На какие ядра и версии подходят товары?',
    a: 'В карточке каждого товара указаны версии (1.16.5 — 1.21.11) и ядра: Paper, Purpur, Spigot, Fabric, NeoForge.',
  },
  {
    q: 'Можно ли изменить конфиги под свой сервер?',
    a: 'Да, конфигурации открыты в YAML/JSON и имеют понятную структуру без обфускации настроек.',
  },
  {
    q: 'Какие способы оплаты поддерживаются?',
    a: 'Доступны СБП по QR-коду, банковские карты (МИР, Visa, Mastercard) и оплата Долями (4 платежа по 25%).',
  },
];

export function HomePage() {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openFaq, setOpenFaq] = useState(0);
  const showcase = useRef(null);
  useScrollReveal(showcase, loading);

  useLayoutEffect(() => {
    const el = showcase.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { y: 64, scale: 0.975, opacity: 0.15 },
        {
          y: 0,
          scale: 1,
          opacity: 1,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 96%',
            end: 'top 58%',
            scrub: 0.75,
          },
        },
      );
    }, el);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (loading) return undefined;
    const raf = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(raf);
  }, [loading]);

  useEffect(() => {
    let active = true;
    Promise.all([api.getCategories(), api.getProducts()])
      .then(([cats, prods]) => {
        if (!active) return;
        setCategories(cats);
        setProducts(prods);
      })
      .catch(() => {
        if (active) setError('Не удалось загрузить витрину. Обновите страницу, чтобы повторить попытку.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const popular = useMemo(
    () =>
      [
        ...products.filter((p) =>
          ['ARS Anarchy Server', 'BossCreator', 'SoupVisuals 1.21.1'].includes(p.title)
        ),
        ...products.slice(0, 6),
      ]
        .filter((item, idx, arr) => arr.findIndex((x) => x.id === item.id) === idx)
        .slice(0, 6),
    [products]
  );

  const countByCategory = (slug) =>
    products.filter((p) => p.category_slug === slug).length;

  return (
    <>
      <HomeHero products={popular} />

      <div ref={showcase} id="showcase" tabIndex={-1} className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
        <section aria-labelledby="showcase-title">
          <div className="mb-5 flex items-center justify-between gap-4">
            <h2 id="showcase-title" data-split-text className="font-display text-xl font-bold text-[var(--text-primary)] sm:text-2xl">Витрина</h2>
            <svg width="160" height="6" viewBox="0 0 160 6" fill="none" aria-hidden="true" data-draw-svg className="hidden sm:block">
              <path d="M0 3 H160" stroke="var(--border-strong)" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </div>
          <div data-reveal className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {categories.map((cat) => {
              const Icon = CATEGORY_ICONS[cat.slug] || Blocks;
              return (
                  <Link
                  key={cat.id}
                  data-reveal-item
                  to={`/catalog?category=${cat.slug}`}
                  className="glass-card group flex items-center gap-4 rounded-2xl p-4"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-primary)] transition-colors group-hover:border-[var(--border-hover)]">
                    <Icon data-draw-svg className="h-6 w-6" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="truncate text-sm font-bold text-[var(--text-primary)]">
                        {cat.name}
                      </h3>
                      <span className="inline-flex items-center gap-1">
                        <span className="font-mono-tech rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[11px] text-[var(--text-muted)]">
                          {countByCategory(cat.slug)}
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-[var(--text-muted)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--text-primary)]" aria-hidden="true" />
                      </span>
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-xs text-[var(--text-secondary)]">
                      {CATEGORY_DESCRIPTIONS[cat.slug]}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="mt-12" data-parallax="10">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 data-split-text className="font-display text-xl font-bold text-[var(--text-primary)] sm:text-2xl">
                Популярные товары
              </h2>
            </div>
            <Link
              to="/catalog"
              className="glass-panel inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-[border-color,transform] duration-150 hover:border-[var(--border-hover)] active:scale-[0.97]"
            >
              Смотреть все ({products.length})
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {error ? (
            <p role="alert" className="glass-panel mt-6 rounded-xl p-5 text-sm text-[var(--text-secondary)]">{error}</p>
          ) : loading ? (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <ProductCardSkeleton key={n} />
              ))}
            </div>
          ) : (
            <div data-reveal className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {popular.map((product) => (
                <ProductCard key={product.id} product={product} reveal />
              ))}
            </div>
          )}
        </section>

        <section className="mt-16 sm:mt-20" aria-labelledby="how-it-works-title">
          <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 id="how-it-works-title" data-split-text className="font-display text-xl font-bold text-[var(--text-primary)] sm:text-2xl">
                Как работает выдача
              </h2>
              <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                От выбора решения до запуска на сервере — меньше двух минут.
              </p>
            </div>
            <svg width="140" height="4" viewBox="0 0 140 4" fill="none" aria-hidden="true" data-draw-svg className="hidden sm:block">
              <path d="M0 2 H140" stroke="var(--border-strong)" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </div>
          <div data-reveal className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {PROCESS_STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div key={step.num} data-reveal-item className="glass-card flex flex-col rounded-2xl p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tech rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-primary)]">
                      {step.num}
                    </span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-primary)]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                  <h3 className="mt-4 text-sm font-bold text-[var(--text-primary)]">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {step.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="mt-16 sm:mt-20" aria-labelledby="standard-title">
          <div className="mb-6 flex items-center justify-between gap-4">
            <h2 id="standard-title" data-split-text className="font-display text-xl font-bold text-[var(--text-primary)] sm:text-2xl">
              Инженерный стандарт «Точка.»
            </h2>
            <svg width="140" height="4" viewBox="0 0 140 4" fill="none" aria-hidden="true" data-draw-svg className="hidden sm:block">
              <path d="M0 2 H140" stroke="var(--border-strong)" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </div>
          <div data-reveal className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {STANDARD_METRICS.map((item) => (
              <div key={item.label} data-reveal-item className="glass-card rounded-2xl p-4 sm:p-5">
                <div className="font-mono-tech text-lg font-bold text-[var(--text-primary)] sm:text-2xl">
                  {item.value}
                </div>
                <p className="mt-1.5 text-xs leading-snug text-[var(--text-secondary)]">
                  {item.label}
                </p>
              </div>
            ))}
          </div>
          <div data-reveal className="mt-4 grid gap-4 md:grid-cols-2">
            {STANDARD_ADVANTAGES.map((adv) => {
              const Icon = adv.icon;
              return (
                <div key={adv.title} data-reveal-item className="glass-card flex items-start gap-4 rounded-2xl p-5 sm:p-6">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-primary)]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-[var(--text-primary)]">
                      {adv.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {adv.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="mt-16 sm:mt-20" aria-labelledby="reviews-title">
          <div className="mb-6 flex items-center justify-between gap-4">
            <h2 id="reviews-title" data-split-text className="font-display text-xl font-bold text-[var(--text-primary)] sm:text-2xl">
              Отзывы владельцев серверов
            </h2>
          </div>
          <div data-reveal className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {OWNER_REVIEWS.map((review, idx) => (
              <article
                key={review.name}
                data-reveal-item
                className={`glass-card flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl p-5 sm:p-6 ${
                  idx === 2 ? 'md:col-span-2 lg:col-span-1' : ''
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono-tech rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)]">
                      {review.product}
                    </span>
                    <div className="flex items-center gap-0.5 text-[var(--text-primary)]" aria-label="Оценка 5 из 5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star key={star} className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      ))}
                    </div>
                  </div>
                  <p className="mt-4 break-words [overflow-wrap:anywhere] text-sm leading-relaxed text-[var(--text-primary)]">
                    «{review.text}»
                  </p>
                </div>
                <div className="mt-5 border-t border-[var(--border)] pt-3">
                  <div className="text-sm font-bold text-[var(--text-primary)]">{review.name}</div>
                  <div className="text-xs text-[var(--text-muted)]">{review.role}</div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-16 sm:mt-20" aria-labelledby="faq-title">
          <div className="mb-6">
            <h2 id="faq-title" data-split-text className="font-display text-xl font-bold text-[var(--text-primary)] sm:text-2xl">
              Частые вопросы
            </h2>
          </div>
          <div data-reveal className="grid items-start gap-3 md:grid-cols-2">
            {HOME_FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} data-reveal-item className="glass-card rounded-2xl">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-4 p-5 text-left cursor-pointer"
                  >
                    <span className="text-sm font-bold text-[var(--text-primary)]">{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[var(--text-primary)]' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                      isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="border-t border-[var(--border)] px-5 pb-5 pt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                        {item.a}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="mt-12 sm:mt-16" aria-labelledby="final-cta-title">
          <div className="glass-panel flex flex-col justify-between gap-6 rounded-2xl border-[var(--border-strong)] p-6 sm:p-9 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <h2 id="final-cta-title" className="font-display text-xl font-bold text-[var(--text-primary)] sm:text-2xl">
                Готовы запустить свой сервер?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                Выберите готовую сборку, плагин или карту в каталоге «Точка.» — всё протестировано и готово к старту.
              </p>
            </div>
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <Link
                to="/catalog"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-3 text-sm font-bold text-[var(--accent-fg)] transition-[background-color,transform] duration-150 hover:bg-[var(--accent-hover)] active:scale-[0.97]"
              >
                Перейти в каталог
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/catalog?category=builds"
                className="inline-flex items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-5 py-3 text-sm font-semibold text-[var(--text-primary)] transition-[border-color,transform] duration-150 hover:border-[var(--border-hover)] active:scale-[0.97]"
              >
                Смотреть сборки
              </Link>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
