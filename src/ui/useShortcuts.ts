import { useEffect } from 'react';
import { MODES } from '@/modes/registry';
import { changeVolume, seekBy, toggleFullscreen, toggleMute, togglePlay } from '@/player/actions';
import { useSession } from '@/state/sessionStore';
import { useSettings } from '@/state/settingsStore';

export const useShortcuts = (): void => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const session = useSession.getState();
      const target = e.target instanceof HTMLElement ? e.target : null;
      const onSlider = target instanceof HTMLInputElement;
      const onButton = target?.closest('button') !== null && target !== null;

      switch (e.key) {
        case ' ':
          // Sobre un botón, el espacio pulsa ese botón.
          if (onButton) return;
          togglePlay();
          break;
        case 'ArrowLeft':
        case 'ArrowRight':
          if (onSlider) return;
          seekBy(e.key === 'ArrowLeft' ? -5 : 5);
          break;
        case 'ArrowUp':
        case 'ArrowDown':
          if (onSlider || session.settingsOpen) return;
          changeVolume(useSettings.getState().volume + (e.key === 'ArrowUp' ? 0.05 : -0.05));
          break;
        case 'Tab':
          if (session.hidden !== 'no') session.setHidden('no');
          return;
        case 'Escape':
          if (session.hidden !== 'no') session.setHidden('no');
          else session.setSettingsOpen(false);
          return;
        default: {
          const key = e.key.toLowerCase();
          if (e.repeat) return;
          if (key === 'm') toggleMute();
          else if (key === 'f') toggleFullscreen();
          else if (key === 'h') session.setHidden(session.hidden === 'no' ? 'manual' : 'no');
          else if (/^[1-9]$/.test(key)) {
            const mode = MODES[Number(key) - 1];
            if (mode) useSettings.getState().patch({ mode: mode.id });
          } else return;
        }
      }
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
};
