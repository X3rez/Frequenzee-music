import { X } from 'lucide-react';
import { type ReactNode, useEffect, useRef } from 'react';
import { useT } from '@/i18n/useT';
import { PALETTE_IDS, PALETTES } from '@/settings/palettes';
import { PRESET_IDS, type QualitySetting } from '@/settings/schema';
import { useSession } from '@/state/sessionStore';
import { useSettings } from '@/state/settingsStore';
import { useReducedMotion } from '@/visualization/useReducedMotion';
import { IconButton } from './IconButton';
import { Options } from './Options';
import { Reveal } from './Reveal';
import { Slider } from './Slider';

const Group = ({ title, aside, children }: { title: string; aside?: string; children: ReactNode }) => (
  <section data-line className="border-t border-hair pt-3 pb-5">
    <h3 className="mb-2 flex justify-between text-body">
      {title}
      {aside && <span className="text-label text-dim">{aside}</span>}
    </h3>
    {children}
  </section>
);

const Body = () => {
  const t = useT();
  const { palette, preset, quality, locale } = useSettings();
  const { setPalette, applyPreset, patch, restore } = useSettings.getState();
  const reduced = useReducedMotion();
  const webgl = useSession((s) => s.webgl);
  const close = useRef<HTMLDivElement>(null);
  useEffect(() => close.current?.querySelector('button')?.focus({ preventScroll: true }), []);

  const qualities: { value: QualitySetting; label: string }[] = [
    { value: 'auto', label: t('qualityAuto') },
    { value: 'low', label: t('qualityLow') },
    { value: 'medium', label: t('qualityMedium') },
    { value: 'high', label: t('qualityHigh') },
  ];

  return (
    <>
      <div data-line ref={close} className="flex items-center justify-between py-2">
        <h2 className="text-body">{t('settings')}</h2>
        <div className="-mr-3">
          <IconButton icon={X} label={t('closeSettings')} onClick={() => useSession.getState().setSettingsOpen(false)} />
        </div>
      </div>

      <Group title={t('presets')}>
        <div className="grid grid-cols-2 gap-x-6">
          {PRESET_IDS.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={preset === id}
              onClick={() => applyPreset(id)}
              className="group flex min-h-9 items-center gap-2.5 text-left text-label text-dim transition-colors hover:text-paper aria-pressed:text-paper"
            >
              <span aria-hidden className="h-px w-2 bg-hair transition-[width,background-color] duration-300 group-hover:w-4 group-aria-pressed:w-4 group-aria-pressed:bg-signal" />
              {PALETTES[id].name}
            </button>
          ))}
        </div>
      </Group>

      <Group title={t('palette')} aside={PALETTES[palette].name}>
        <div className="flex gap-2">
          {PALETTE_IDS.map((id) => {
            const p = PALETTES[id];
            return (
              <button
                key={id}
                type="button"
                aria-label={p.name}
                title={p.name}
                aria-pressed={palette === id}
                onClick={() => setPalette(id)}
                className="group h-11 flex-1"
              >
                <span
                  className="block h-6 transition-[height] duration-300 group-hover:h-8 group-aria-pressed:h-10"
                  style={{ background: `linear-gradient(${p.accent} 0 12%, ${p.high} 12% 40%, ${p.mid} 40% 70%, ${p.low} 70%)` }}
                />
              </button>
            );
          })}
        </div>
      </Group>

      <Group title={t('groupImage')}>
        <Slider setting="intensity" label={t('intensity')} />
        <Slider setting="bloom" label={t('bloom')} />
        <Slider setting="saturation" label={t('saturation')} />
        <Slider setting="particles" label={t('particles')} />
      </Group>

      <Group title={t('groupMotion')}>
        <Slider setting="speed" label={t('speed')} />
        <Slider setting="rotation" label={t('rotation')} />
        <Slider setting="zoom" label={t('zoom')} />
      </Group>

      <Group title={t('groupSound')}>
        <Slider setting="sensitivity" label={t('sensitivity')} meter="energy" />
        <Slider setting="bassGain" label={t('bassGain')} meter="bass" />
        <Slider setting="midGain" label={t('midGain')} meter="mid" />
        <Slider setting="trebleGain" label={t('trebleGain')} meter="treble" />
      </Group>

      <Group title={t('groupSystem')}>
        {webgl && <Options label={t('quality')} value={quality} options={qualities} onChange={(value) => patch({ quality: value })} />}
        <Options
          label={t('reducedMotion')}
          value={reduced ? 'reduced' : 'full'}
          options={[{ value: 'full', label: t('off') }, { value: 'reduced', label: t('on') }]}
          onChange={(value) => patch({ motion: value })}
        />
        <Options
          label={t('language')}
          value={locale}
          options={[{ value: 'es', label: 'Español' }, { value: 'en', label: 'English' }]}
          onChange={(value) => patch({ locale: value })}
        />
        <button
          type="button"
          onClick={restore}
          className="mt-4 min-h-11 w-full border border-hair text-label transition-colors hover:border-paper hover:bg-paper hover:text-void"
        >
          {t('restore')}
        </button>
      </Group>
    </>
  );
};

export const SettingsPanel = () => {
  const open = useSession((s) => s.settingsOpen);
  const t = useT();
  return (
    <Reveal
      show={open}
      x={24}
      className="panel-scroll pointer-events-auto fixed inset-x-0 bottom-0 z-20 h-[58dvh] overflow-y-auto border-t border-hair bg-void px-6 sm:inset-y-0 sm:right-0 sm:left-auto sm:h-auto sm:w-[340px] sm:border-t-0 sm:border-l"
    >
      <aside aria-label={t('settings')}>
        <Body />
      </aside>
    </Reveal>
  );
};
