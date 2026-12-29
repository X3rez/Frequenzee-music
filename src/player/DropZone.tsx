import { useEffect, useState } from 'react';
import { useT } from '@/i18n/useT';
import { useSession } from '@/state/sessionStore';
import { openFiles } from './actions';

const hasFiles = (e: DragEvent): boolean => e.dataTransfer?.types.includes('Files') ?? false;

/** Toda la ventana acepta archivos. */
export const DropZone = () => {
  const t = useT();
  const [active, setActive] = useState(false);

  useEffect(() => {
    // Los hijos también emiten enter/leave: se cuenta la profundidad.
    let depth = 0;
    const enter = (e: DragEvent): void => {
      if (!hasFiles(e)) return;
      depth++;
      setActive(true);
    };
    const leave = (e: DragEvent): void => {
      if (!hasFiles(e)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) setActive(false);
    };
    const over = (e: DragEvent): void => {
      if (hasFiles(e)) e.preventDefault();
    };
    const drop = (e: DragEvent): void => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth = 0;
      setActive(false);
      useSession.getState().setHidden('no');
      if (e.dataTransfer) openFiles(e.dataTransfer.files);
    };
    window.addEventListener('dragenter', enter);
    window.addEventListener('dragleave', leave);
    window.addEventListener('dragover', over);
    window.addEventListener('drop', drop);
    return () => {
      window.removeEventListener('dragenter', enter);
      window.removeEventListener('dragleave', leave);
      window.removeEventListener('dragover', over);
      window.removeEventListener('drop', drop);
    };
  }, []);

  return (
    <div
      aria-hidden={!active}
      className={`pointer-events-none fixed inset-4 z-40 grid place-items-center border border-paper bg-void/60 text-[clamp(1.5rem,4vw,3rem)] tracking-[-0.05em] transition-[opacity,scale] duration-300 ${active ? 'scale-100 opacity-100' : 'scale-[1.02] opacity-0'}`}
    >
      {t('dropActive')}
    </div>
  );
};
