import { Pause, Play, SkipBack } from 'lucide-react';
import { engine } from '@/audio';
import { useT } from '@/i18n/useT';
import { useSession } from '@/state/sessionStore';
import { IconButton } from '@/ui/IconButton';
import { Reveal } from '@/ui/Reveal';
import { trackNameFromFile } from '@/utils/time';
import { restart, togglePlay } from './actions';
import { SeekScale } from './SeekScale';
import { SourcePicker } from './SourcePicker';
import { Volume } from './Volume';

const Title = () => {
  const t = useT();
  const source = useSession((s) => s.source);
  const trackName = useSession((s) => s.trackName);
  const title = source === 'mic' ? t('sourceMic') : source === 'demo' ? t('sourceDemo') : trackNameFromFile(trackName);
  return (
    <h1 data-line title={trackName || undefined} className="truncate text-[clamp(1.25rem,2.6vw,2.25rem)] leading-tight tracking-[-0.045em]">
      {title}
    </h1>
  );
};

/** Consola inferior: título, escala de progreso y transporte. */
export const Deck = () => {
  const t = useT();
  const source = useSession((s) => s.source);
  const playing = useSession((s) => s.status === 'playing');
  const demoAudible = useSession((s) => s.demoAudible);
  const settingsOpen = useSession((s) => s.settingsOpen);
  const timeline = source === 'file' || source === 'demo';

  return (
    <Reveal
      show={source !== 'none'}
      y={20}
      delay={0.7}
      className={`pointer-events-none fixed bottom-0 left-0 z-10 bg-linear-to-t from-void/85 to-transparent px-6 pt-16 pb-3 transition-[right] duration-500 sm:px-10 sm:pb-6 ${settingsOpen ? 'right-0 sm:right-[340px]' : 'right-0'}`}
    >
      <Title />
      <div data-line className="pointer-events-auto mt-2">
        <SeekScale />
      </div>
      <div data-line className="mt-1 flex flex-wrap items-center gap-x-6">
        {timeline && (
          <div className="pointer-events-auto -ml-3 flex">
            <IconButton icon={SkipBack} label={t('restart')} onClick={restart} />
            <IconButton icon={playing ? Pause : Play} label={t(playing ? 'pause' : 'play')} onClick={togglePlay} size={22} />
          </div>
        )}
        {source !== 'mic' && (
          <div className="pointer-events-auto max-sm:-ml-3">
            <Volume />
          </div>
        )}
        {source === 'demo' && (
          <button
            type="button"
            onClick={() => engine.setDemoAudible(!demoAudible)}
            className="pointer-events-auto min-h-11 text-label text-dim transition-colors hover:text-paper"
          >
            {t(demoAudible ? 'muteDemo' : 'hearDemo')}
          </button>
        )}
        <div className="sm:ml-auto">
          <SourcePicker />
        </div>
      </div>
    </Reveal>
  );
};
