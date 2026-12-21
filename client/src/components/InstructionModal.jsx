import { useEffect } from 'react';
import { BookOpen, Copy, KeyRound, Terminal, X } from 'lucide-react';
import { useToast } from '../context/ToastContext';

function buildGuide(product) {
  const slug = product?.category_slug || '';
  const core = product?.server_core || 'Paper';
  const mcVersion = product?.mc_versions || '1.21';
  const hasKeyLimit = product?.keys_left !== null && product?.keys_left !== undefined;

  if (slug === 'mods') {
    const loader = core === 'Forge' ? 'Forge' : core === 'NeoForge' ? 'NeoForge' : 'Fabric';
    const command = '.minecraft/mods/';
    const steps = [
      `Установите загрузчик ${loader} для Minecraft ${mcVersion} в вашем лаунчере.`,
      'Скачайте архив и скопируйте .jar файл мода в папку .minecraft/mods/ (для серверных модов — в папку mods/ на сервере).',
      'Запустите игру и проверьте, что мод появился в списке установленных модификаций.',
    ];
    if (hasKeyLimit) {
      steps.push('При первом запуске введите выданный лицензионный ключ для привязки к вашему устройству.');
    }
    return { subtitle: `Установка мода (${loader} · ${mcVersion})`, path: command, steps };
  }

  if (slug === 'plugins') {
    return {
      subtitle: `Установка плагина (${core} · ${mcVersion})`,
      path: 'server/plugins/',
      steps: [
        `Убедитесь, что сервер работает на ядре ${core} версии ${mcVersion}.`,
        'Остановите сервер и загрузите .jar файл плагина в каталог server/plugins/.',
        'Запустите сервер, проверьте консоль и при необходимости настройте созданные файлы в plugins/.',
      ],
    };
  }

  if (slug === 'maps') {
    return {
      subtitle: `Установка карты (${core} · ${mcVersion})`,
      path: 'server/world/',
      steps: [
        'Сделайте резервную копию текущего мира сервера или одиночной игры.',
        'Распакуйте архив карты в каталог мира (world/) или загрузите файл .schem в plugins/FastAsyncWorldEdit/schematics/.',
        `Запустите сервер на версии Minecraft ${mcVersion} и проверьте координаты спавна.`,
      ],
    };
  }

  if (slug === 'resourcepacks') {
    return {
      subtitle: `Установка ресурспака (MC ${mcVersion})`,
      path: '.minecraft/resourcepacks/',
      steps: [
        'Скачайте .zip архив ресурспака без его распаковки.',
        'Поместите файл в папку .minecraft/resourcepacks/.',
        'В настройках игры откройте «Пакеты ресурсов» и переместите набор в правую колонку.',
      ],
    };
  }

  return {
    subtitle: `Запуск сборки сервера (${core} · ${mcVersion})`,
    path: 'java -Xms4G -Xmx8G -jar server.jar nogui',
    steps: [
      'Распакуйте архив готовой сборки в пустую папку на сервере или локальном ПК.',
      `Проверьте наличие подходящей версии Java и ядра ${core} (${mcVersion}).`,
      'Примите EULA (eula=true в eula.txt) и запустите сервер стартовым скриптом.',
    ],
  };
}

export function InstructionModal({ isOpen, onClose, product }) {
  const { showToast } = useToast();

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !product) return null;

  const guide = buildGuide(product);
  const hasKeyLimit = product.keys_left !== null && product.keys_left !== undefined;

  const copyPath = async () => {
    try {
      await navigator.clipboard.writeText(guide.path);
      showToast('Путь / команда скопированы');
    } catch {
      showToast(guide.path, 'info');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Инструкция по установке"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="glass-panel modal-entrance overscroll-contain max-h-[90svh] w-full max-w-xl overflow-y-auto rounded-2xl border-[var(--border-strong)] p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] pb-4">
          <div className="flex min-w-0 items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--accent-soft)] text-[var(--text-primary)]">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Инструкция по установке
              </h2>
              <p className="mt-0.5 break-words [overflow-wrap:anywhere] text-xs text-[var(--text-secondary)]">
                {product.title}
              </p>
              <p className="font-mono-tech mt-1 text-[11px] text-[var(--text-muted)]">
                {guide.subtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть инструкцию"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-muted)] transition-colors hover:border-[var(--border-hover)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ol className="mt-5 space-y-3 text-sm text-[var(--text-secondary)]">
          {guide.steps.map((step, idx) => (
            <li key={idx} className="flex items-start gap-3">
              <span className="font-mono-tech mt-0.5 shrink-0 rounded bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-primary)]">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <span className="min-w-0 break-words leading-relaxed">{step}</span>
            </li>
          ))}
        </ol>

        <div className="mt-5 rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)]/70 p-3.5">
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
            Папка / команда
          </div>
          <div className="flex items-center justify-between gap-2">
            <code className="font-mono-tech min-w-0 break-all text-xs text-[var(--text-primary)]">
              {guide.path}
            </code>
            <button
              type="button"
              onClick={copyPath}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-hover)] cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Копировать
            </button>
          </div>
        </div>

        {hasKeyLimit && (
          <div className="mt-4 rounded-xl border border-[var(--border-strong)] bg-[var(--accent-soft)] p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
              <KeyRound className="h-4 w-4 shrink-0" aria-hidden="true" />
              Активация лицензионного ключа
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              Для мода действует лимитированный выпуск: осталось{' '}
              <strong className="font-mono-tech text-[var(--text-primary)]">
                {product.keys_left}
              </strong>{' '}
              из{' '}
              <strong className="font-mono-tech text-[var(--text-primary)]">
                {product.keys_total}
              </strong>{' '}
              ключей. После подтверждения заказа ключ привязывается к одному аккаунту.
            </p>
          </div>
        )}

        <div className="mt-6 flex justify-end border-t border-[var(--border)] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-bold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] cursor-pointer"
          >
            Понятно
          </button>
        </div>
      </div>
    </div>
  );
}
