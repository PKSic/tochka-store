import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';

export function CustomSelect({
  value,
  onChange,
  options,
  ariaLabel,
  className = '',
  size = 'md',
  disabled = false,
  mono = false,
}) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 180, above: false });
  const triggerRef = useRef(null);
  const listRef = useRef(null);
  const listboxId = useId();

  const normalizedValue = String(value ?? '');
  const selected = options.find((opt) => String(opt.value) === normalizedValue) || options[0];

  const updatePosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const above = spaceBelow < 220 && rect.top > spaceBelow;
    setCoords({
      top: above ? rect.top - 6 : rect.bottom + 6,
      left: rect.left,
      width: Math.max(rect.width, 168),
      above,
    });
  };

  useEffect(() => {
    if (!open) return undefined;
    updatePosition();

    const handlePointerDown = (e) => {
      if (
        triggerRef.current?.contains(e.target) ||
        listRef.current?.contains(e.target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const idx = options.findIndex((o) => String(o.value) === normalizedValue);
        const delta = e.key === 'ArrowDown' ? 1 : -1;
        const nextIdx = (idx + delta + options.length) % options.length;
        onChange(options[nextIdx].value);
      } else if (e.key === 'Enter') {
        setOpen(false);
      }
    };

    const handleReposition = () => updatePosition();

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleReposition, true);
    window.addEventListener('resize', handleReposition);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleReposition, true);
      window.removeEventListener('resize', handleReposition);
    };
  }, [open, normalizedValue, options, onChange]);

  const sizeClasses = size === 'sm' ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-2 text-sm';

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        onClick={() => {
          if (disabled) return;
          if (!open) updatePosition();
          setOpen((prev) => !prev);
        }}
        className={`ui-input glass-panel inline-flex items-center justify-between gap-2.5 rounded-xl font-medium transition-[border-color,box-shadow,transform] duration-150 active:scale-[0.98] disabled:opacity-50 cursor-pointer ${sizeClasses} ${
          mono ? 'font-mono-tech' : ''
        } ${className}`}
      >
        <span className="inline-flex min-w-0 items-center gap-2 truncate">
          {selected?.dotClass && (
            <span className={`h-2 w-2 shrink-0 rounded-full ${selected.dotClass}`} aria-hidden="true" />
          )}
          <span className="truncate">{selected?.label ?? ''}</span>
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] transition-transform duration-150 ${
            open ? 'rotate-180 text-[var(--text-primary)]' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open &&
        createPortal(
          <div
            ref={listRef}
            id={listboxId}
            role="listbox"
            aria-label={ariaLabel}
            style={{
              position: 'fixed',
              left: `${Math.min(coords.left, window.innerWidth - coords.width - 12)}px`,
              top: `${coords.top}px`,
              minWidth: `${coords.width}px`,
              maxWidth: 'calc(100vw - 24px)',
              transform: coords.above ? 'translateY(-100%)' : undefined,
            }}
            className={`z-[70] max-h-64 overflow-y-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-1.5 shadow-2xl backdrop-blur-xl select-popover-entrance ${
              mono ? 'font-mono-tech' : ''
            }`}
          >
            {options.map((opt) => {
              const isSelected = String(opt.value) === normalizedValue;
              return (
                <button
                  key={String(opt.value)}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                    triggerRef.current?.focus();
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl text-left transition-colors duration-150 cursor-pointer ${
                    size === 'sm' ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-sm'
                  } ${
                    isSelected
                      ? 'bg-[var(--accent)] font-semibold text-[var(--accent-fg)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className="inline-flex min-w-0 items-center gap-2 truncate">
                    {opt.dotClass && (
                      <span className={`h-2 w-2 shrink-0 rounded-full ${opt.dotClass}`} aria-hidden="true" />
                    )}
                    <span className="truncate">{opt.label}</span>
                  </span>
                  {isSelected && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                </button>
              );
            })}
          </div>,
          document.body,
        )}
    </>
  );
}
