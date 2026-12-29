import { useEffect, useRef } from 'react';
import { useT } from '@/i18n/useT';
import { getMode, MODES } from '@/modes/registry';
import { useSettings } from '@/state/settingsStore';

const ROW = 40;

/** Escala de enfoque: el índice se desliza hasta la marca del modo activo. */
export const ModeScale = () => {
  const t = useT();
  const active = getMode(useSettings((s) => s.mode));
  const patch = useSettings((s) => s.patch);
  const index = MODES.indexOf(active);
  const list = useRef<HTMLUListElement>(null);

  // En móvil la lista se desplaza en horizontal: el modo activo queda siempre a la vista.
  useEffect(() => {
    const row = list.current;
    const item = row?.children[index];
    if (!row || !(item instanceof HTMLElement)) return;
    row.scrollTo({ left: item.offsetLeft - (row.clientWidth - item.offsetWidth) / 2, behavior: 'smooth' });
  }, [index]);

  return (
    <nav aria-label={t('modes')} className="pointer-events-auto relative">
      <span
        aria-hidden
        className="absolute left-0 hidden h-px w-8 bg-signal transition-transform duration-700 ease-[cubic-bezier(.2,.9,.2,1)] sm:block"
        style={{ top: ROW / 2, transform: `translateY(${index * ROW}px)` }}
      />
      <ul ref={list} className="flex gap-5 overflow-x-auto [scrollbar-width:none] sm:block sm:overflow-visible">
        {MODES.map((mode) => (
          <li key={mode.id} className="shrink-0">
            <button
              type="button"
              aria-pressed={mode === active}
              onClick={() => patch({ mode: mode.id })}
              style={{ height: ROW }}
              className="group flex items-center gap-3 text-label text-dim transition-colors hover:text-paper aria-pressed:text-paper"
            >
              <span aria-hidden className="hidden h-px w-3 bg-hair transition-[width] duration-500 group-hover:w-5 group-aria-pressed:w-8 sm:block" />
              <span className="border-b border-transparent py-1 group-aria-pressed:border-signal sm:border-0">{mode.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
};
