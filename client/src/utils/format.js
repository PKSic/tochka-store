export function formatPrice(value) {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(num) + ' ₽';
}

export function formatDate(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export const ORDER_STATUS_META = {
  new: {
    label: 'Новый',
    tone: 'diamond',
    dotClass: 'bg-sky-600 dark:bg-sky-400',
    badgeClass: 'border-sky-600/35 bg-sky-500/12 text-sky-700 dark:border-sky-500/40 dark:text-sky-300',
    selectClass: '!border-sky-600/35 !bg-sky-500/10 !text-sky-800 dark:!border-sky-500/40 dark:!text-sky-200',
  },
  processing: {
    label: 'В обработке',
    tone: 'gold',
    dotClass: 'bg-amber-600 dark:bg-amber-400',
    badgeClass: 'border-amber-600/35 bg-amber-500/12 text-amber-800 dark:border-amber-500/40 dark:text-amber-300',
    selectClass: '!border-amber-600/35 !bg-amber-500/10 !text-amber-800 dark:!border-amber-500/40 dark:!text-amber-200',
  },
  completed: {
    label: 'Завершён',
    tone: 'emerald',
    dotClass: 'bg-emerald-600 dark:bg-emerald-400',
    badgeClass: 'border-emerald-600/35 bg-emerald-500/12 text-emerald-800 dark:border-emerald-500/40 dark:text-emerald-300',
    selectClass: '!border-emerald-600/35 !bg-emerald-500/10 !text-emerald-800 dark:!border-emerald-500/40 dark:!text-emerald-200',
  },
};

export const ROLE_META = {
  admin: { label: 'Администратор', tone: 'redstone' },
  manager: { label: 'Менеджер', tone: 'gold' },
  user: { label: 'Покупатель', tone: 'emerald' },
};
