import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { CustomSelect } from '../CustomSelect';

const AVAILABLE_IMAGES = [
  '/images/anarchy-core.png',
  '/images/skyblock-zenith.png',
  '/images/vanilla-create-smp.png',
  '/images/vault-auction-pro.png',
  '/images/clanwars-engine.png',
  '/images/antidupe-shield.png',
  '/images/eldorado-spawn.png',
  '/images/obsidian-citadel.png',
  '/images/etheria-lobby.png',
  '/images/obsidian-ui-pack.png',
  '/images/mythic-weapons-3d.png',
  '/images/classic-optimized-32x.png',
];

export function ProductFormModal({ product, categories, onClose, onSave }) {
  const isEditing = Boolean(product);
  const [form, setForm] = useState({
    title: product?.title || '',
    category_id: product?.category_id || (categories[0]?.id ?? 1),
    short_desc: product?.short_desc || '',
    full_desc: product?.full_desc || '',
    price: product?.price ?? '',
    mc_versions: product?.mc_versions || '1.20.4',
    server_core: product?.server_core || 'Paper',
    image_url: product?.image_url || AVAILABLE_IMAGES[0],
    keys_total: product?.keys_total ?? '',
    keys_left: product?.keys_left ?? '',
    is_active: product?.is_active !== false,
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [saving, onClose]);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.title.trim() || !form.short_desc.trim() || !form.full_desc.trim()) {
      setError('Заполните название, краткое и полное описание');
      return;
    }
    const priceNum = Number(form.price);
    if (Number.isNaN(priceNum) || priceNum <= 0) {
      setError('Укажите корректную цену больше нуля');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        ...form,
        category_id: Number(form.category_id),
        price: priceNum,
      });
    } catch (err) {
      setError(err.message || 'Ошибка сохранения товара');
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? 'Редактирование товара' : 'Новый товар'}
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="glass-panel modal-entrance overscroll-contain max-h-[92svh] w-full max-w-2xl overflow-y-auto rounded-2xl border-[var(--border-strong)] p-4 sm:p-6">
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
            {isEditing ? 'Редактировать товар' : 'Добавить товар'}
          </h2>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            aria-label="Закрыть окно"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-muted)] transition-colors hover:border-[var(--border-hover)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-3.5 py-2 text-xs text-[var(--danger)]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                Название товара
              </label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => handleChange('title', e.target.value)}
                required
                className="ui-input w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                Категория
              </label>
              <CustomSelect
                value={form.category_id}
                onChange={(val) => handleChange('category_id', val)}
                ariaLabel="Категория"
                className="w-full"
                options={categories.map((cat) => ({
                  value: cat.id,
                  label: cat.name,
                }))}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                Цена, ₽
              </label>
              <input
                type="number"
                step="0.01"
                min="1"
                value={form.price}
                onChange={(e) => handleChange('price', e.target.value)}
                required
                className="ui-input font-mono-tech w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                Версия Minecraft
              </label>
              <input
                type="text"
                value={form.mc_versions}
                onChange={(e) => handleChange('mc_versions', e.target.value)}
                placeholder="1.20.4"
                required
                className="ui-input font-mono-tech w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                Ядро сервера
              </label>
              <CustomSelect
                mono
                value={form.server_core}
                onChange={(val) => handleChange('server_core', val)}
                ariaLabel="Ядро сервера"
                className="w-full"
                options={[
                  { value: 'Paper', label: 'Paper' },
                  { value: 'Purpur', label: 'Purpur' },
                  { value: 'Spigot', label: 'Spigot' },
                  { value: 'Fabric', label: 'Fabric' },
                  { value: 'Forge', label: 'Forge' },
                  { value: 'NeoForge', label: 'NeoForge' },
                ]}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                Лимит ключей (всего)
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={form.keys_total}
                onChange={(e) => handleChange('keys_total', e.target.value)}
                placeholder="Без лимита"
                className="ui-input font-mono-tech w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                Осталось ключей
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={form.keys_left}
                onChange={(e) => handleChange('keys_left', e.target.value)}
                placeholder="Без лимита"
                className="ui-input font-mono-tech w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                Обложка
              </label>
              <div className="flex items-center gap-3">
                <img
                  src={form.image_url}
                  alt="Предпросмотр обложки"
                  className="h-12 w-20 shrink-0 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] object-cover"
                />
                <CustomSelect
                  mono
                  value={form.image_url}
                  onChange={(val) => handleChange('image_url', val)}
                  ariaLabel="Обложка"
                  className="flex-1"
                  options={AVAILABLE_IMAGES.map((img) => ({
                    value: img,
                    label: img,
                  }))}
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                Краткое описание
              </label>
              <input
                type="text"
                value={form.short_desc}
                onChange={(e) => handleChange('short_desc', e.target.value)}
                required
                className="ui-input w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                Полное описание
              </label>
              <textarea
                rows="4"
                value={form.full_desc}
                onChange={(e) => handleChange('full_desc', e.target.value)}
                required
                className="ui-input w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-sm text-[var(--text-primary)] sm:col-span-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => handleChange('is_active', e.target.checked)}
                className="h-4 w-4 accent-[var(--accent)]"
              />
              Отображать товар в каталоге
            </label>
          </div>

          <div className="flex flex-col-reverse gap-2.5 border-t border-[var(--border)] pt-4 sm:flex-row sm:justify-end sm:gap-3">
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] sm:w-auto sm:py-2 cursor-pointer"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-bold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 sm:w-auto sm:py-2 cursor-pointer"
            >
              {saving ? 'Сохранение...' : isEditing ? 'Сохранить' : 'Создать'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
