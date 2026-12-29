import gsap from 'gsap';
import { type CSSProperties, useEffect, useId, useRef } from 'react';
import { audioFrame } from '@/analysis/AudioFrame';
import { type NumericKey, RANGES } from '@/settings/schema';
import { useSettings } from '@/state/settingsStore';

interface Props {
  setting: NumericKey;
  label: string;
  /** Muestra bajo la escala el nivel en vivo de esa banda. */
  meter?: 'bass' | 'mid' | 'treble' | 'energy';
}

const METER_FULL = 1.5;

const Meter = ({ band }: { band: NonNullable<Props['meter']> }) => {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const draw = (): void => {
      if (ref.current) ref.current.style.transform = `scaleX(${Math.min(1, audioFrame[band] / METER_FULL).toFixed(3)})`;
    };
    gsap.ticker.add(draw);
    return () => gsap.ticker.remove(draw);
  }, [band]);
  return <span ref={ref} aria-hidden className="pointer-events-none absolute inset-x-0 top-[calc(50%+3px)] h-[3px] origin-left scale-x-0 bg-signal" />;
};

export const Slider = ({ setting, label, meter }: Props) => {
  const id = useId();
  const value = useSettings((s) => s[setting]);
  const setNumber = useSettings((s) => s.setNumber);
  const { min, max, step, initial } = RANGES[setting];
  const percent = Math.round(value * 100);
  const fill = { '--fill': `${((value - min) / (max - min)) * 100}%` } as CSSProperties;

  return (
    <div className="pt-1.5">
      <div className="flex justify-between text-label">
        <label htmlFor={id} className="text-dim">{label}</label>
        <span>{percent}</span>
      </div>
      <div className="relative flex items-center">
        <span
          aria-hidden
          className="absolute top-1/2 h-[5px] w-px -translate-y-full bg-dim"
          style={{ left: `${((initial - min) / (max - min)) * 100}%` }}
        />
        <input
          id={id}
          type="range"
          className="scale-input relative"
          style={fill}
          min={min}
          max={max}
          step={step}
          value={value}
          aria-valuetext={`${percent} %`}
          onChange={(e) => setNumber(setting, e.currentTarget.valueAsNumber)}
          onDoubleClick={() => setNumber(setting, initial)}
        />
        {meter && <Meter band={meter} />}
      </div>
    </div>
  );
};
