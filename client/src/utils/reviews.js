const REVIEWS_STORAGE_KEY = 'tochka_product_reviews_v1';

const DEFAULT_REVIEWS = [
  {
    id: 'seed-1',
    author: 'Артём Власов',
    rating: 5,
    date: '2026-12-10T10:15:00.000Z',
    text: 'Поставил на прод за 10 минут без единого конфликта. Конфиги аккуратные, TPS стабильно держит 20 при пиковом онлайне.',
  },
  {
    id: 'seed-2',
    author: 'Никита Громов',
    rating: 5,
    date: '2026-12-12T15:40:00.000Z',
    text: 'Архив проверен, структура понятная, есть все права и стартовая инструкция. Сэкономило пару вечеров настройки.',
  },
  {
    id: 'seed-3',
    author: 'Даниил Орлов',
    rating: 4,
    date: '2026-12-15T18:20:00.000Z',
    text: 'Отличное решение за свою цену. Легко кастомизируется под свой стиль сервера, поддержка подсказала по ядру.',
  },
  {
    id: 'seed-4',
    author: 'Максим Соколов',
    rating: 5,
    date: '2026-12-16T12:10:00.000Z',
    text: 'Развернули сборку перед вайпом — игроки отметили плавный геймплей и отсутствие просадок. Всё работает из коробки.',
  },
];

function readStore() {
  try {
    const raw = localStorage.getItem(REVIEWS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeStore(store) {
  try {
    localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(store));
  } catch {
  }
}

export function getProductReviews(productId) {
  const key = String(productId);
  const store = readStore();
  const custom = Array.isArray(store[key]) ? store[key] : [];
  return [...custom, ...DEFAULT_REVIEWS];
}

export function getOrderProductReview(productId, orderId) {
  const key = String(productId);
  const store = readStore();
  const custom = Array.isArray(store[key]) ? store[key] : [];
  return custom.find((entry) => entry && String(entry.orderId) === String(orderId)) || null;
}

export function addProductReview(productId, { author, rating, text, orderId = null }) {
  const key = String(productId);
  const store = readStore();
  const current = Array.isArray(store[key]) ? store[key] : [];
  const nextReview = {
    id: `rev-${Date.now()}`,
    author: String(author || 'Покупатель').trim(),
    rating: Math.max(1, Math.min(5, Number(rating) || 5)),
    date: new Date().toISOString(),
    text: String(text || '').trim(),
    orderId: orderId ?? null,
  };
  store[key] = [nextReview, ...current];
  writeStore(store);
  return [...store[key], ...DEFAULT_REVIEWS];
}
