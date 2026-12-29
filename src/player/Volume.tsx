import { Volume2, VolumeX } from 'lucide-react';
import type { CSSProperties } from 'react';
import { useT } from '@/i18n/useT';
import { useSettings } from '@/state/settingsStore';
import { IconButton } from '@/ui/IconButton';
import { changeVolume, toggleMute } from './actions';

export const Volume = () => {
  const t = useT();
  const volume = useSettings((s) => s.volume);
  const muted = useSettings((s) => s.muted);
  const shown = muted ? 0 : volume;
  return (
    <div className="flex items-center">
      <IconButton
        icon={shown === 0 ? VolumeX : Volume2}
        label={`${t(muted ? 'unmute' : 'mute')} (M)`}
        onClick={toggleMute}
      />
      <input
        type="range"
        className="scale-input !w-20 sm:!w-28"
        style={{ '--fill': `${shown * 100}%` } as CSSProperties}
        aria-label={t('volume')}
        aria-valuetext={`${Math.round(shown * 100)} %`}
        min={0}
        max={1}
        step={0.01}
        value={shown}
        onChange={(e) => changeVolume(e.currentTarget.valueAsNumber)}
      />
    </div>
  );
};
