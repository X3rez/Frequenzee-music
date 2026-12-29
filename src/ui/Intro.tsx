import { useT } from '@/i18n/useT';
import { SourcePicker } from '@/player/SourcePicker';
import { useSession } from '@/state/sessionStore';
import { Reveal } from './Reveal';

export const Intro = () => {
  const t = useT();
  const show = useSession((s) => s.source === 'none');
  const settingsOpen = useSession((s) => s.settingsOpen);
  return (
    <Reveal show={show} y={28} delay={0.5} className={`pointer-events-none fixed left-0 bottom-0 z-10 px-6 pb-8 transition-[right] duration-500 sm:px-10 sm:pb-10 ${settingsOpen ? 'right-0 sm:right-[340px]' : 'right-0'}`}>
      <h1 data-line className="-ml-[0.05em] text-[clamp(2.75rem,10.5vw,9.5rem)] leading-[0.95] tracking-[-0.075em]">
        Frequenzee
      </h1>
      <div data-line className="mt-6 flex flex-col gap-x-8 gap-y-4 sm:mt-8 sm:flex-row sm:items-center">
        <SourcePicker prominent />
        <p className="text-label text-dim sm:ml-auto sm:text-right">{t('formats')} <span className="pointer-coarse:hidden">{t('dropHint')}</span></p>
      </div>
    </Reveal>
  );
};
