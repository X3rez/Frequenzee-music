import { useEffect, useState } from 'react';
import type { MessageKey } from '@/i18n/es';
import { useT } from '@/i18n/useT';
import { useSession } from '@/state/sessionStore';
import { Reveal } from './Reveal';

const VISIBLE_MS = 6000;

/** Avisos y errores: una línea de texto que se retira sola. */
export const Notice = () => {
  const t = useT();
  const notice = useSession((s) => s.notice);
  const [last, setLast] = useState<MessageKey | null>(null);
  if (notice && notice.key !== last) setLast(notice.key);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => useSession.getState().clearNotice(), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 top-16 z-30 flex justify-center px-6 sm:top-5">
      <Reveal show={notice !== null} y={-10} className="max-w-[56ch] bg-void px-4 py-2.5 text-center text-label">
        {last && t(last)}
      </Reveal>
    </div>
  );
};
