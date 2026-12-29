import { EyeOff, Maximize, Minimize, SlidersHorizontal } from 'lucide-react';
import { useT } from '@/i18n/useT';
import { toggleFullscreen } from '@/player/actions';
import { Deck } from '@/player/Deck';
import { DropZone } from '@/player/DropZone';
import { useSession } from '@/state/sessionStore';
import { IconButton } from './IconButton';
import { Intro } from './Intro';
import { ModeScale } from './ModeScale';
import { Notice } from './Notice';
import { SettingsPanel } from './SettingsPanel';
import { useFullscreen } from './useFullscreen';
import { useIdleHide } from './useIdleHide';
import { useShortcuts } from './useShortcuts';

export const Interface = () => {
  useIdleHide();
  useShortcuts();
  const t = useT();
  const hidden = useSession((s) => s.hidden);
  const settingsOpen = useSession((s) => s.settingsOpen);
  const webgl = useSession((s) => s.webgl);
  const fullscreen = useFullscreen();
  const { setSettingsOpen, setHidden } = useSession.getState();

  return (
    <>
      {hidden !== 'no' && <style>{'body{cursor:none}'}</style>}
      <div
        inert={hidden !== 'no'}
        className={`transition-opacity ${hidden === 'no' ? 'opacity-100 duration-300' : 'opacity-0 duration-1000'}`}
      >
        <Intro />
        <Deck />
        <header className="pointer-events-none fixed inset-x-0 top-0 z-10 flex justify-end px-3 py-3 sm:px-7 sm:py-5">
          <div className={`pointer-events-auto flex ${settingsOpen ? 'sm:invisible' : ''}`}>
            <IconButton icon={EyeOff} label={`${t('hideInterface')} (H)`} onClick={() => setHidden('manual')} />
            {document.fullscreenEnabled && (
              <IconButton
                icon={fullscreen ? Minimize : Maximize}
                label={`${t(fullscreen ? 'exitFullscreen' : 'fullscreen')} (F)`}
                onClick={toggleFullscreen}
              />
            )}
            <IconButton icon={SlidersHorizontal} label={t('settings')} pressed={settingsOpen} onClick={() => setSettingsOpen(!settingsOpen)} />
          </div>
        </header>
        {webgl && (
          <div className="pointer-events-none fixed inset-x-0 top-14 z-10 px-6 sm:inset-x-auto sm:top-6 sm:left-10 sm:px-0">
            <ModeScale />
          </div>
        )}
        <SettingsPanel />
      </div>
      <HiddenHint show={hidden === 'manual'} text={t('hiddenHint')} />
      <Notice />
      <DropZone />
    </>
  );
};

/** Recuerda cómo volver y se desvanece solo. */
const HiddenHint = ({ show, text }: { show: boolean; text: string }) =>
  show ? (
    <p className="pointer-events-none fixed inset-x-0 bottom-10 z-10 animate-[hint_3.5s_ease_forwards] text-center text-label text-dim">{text}</p>
  ) : null;
