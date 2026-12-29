import { clamp } from '@/utils/math';
import { PALETTE_IDS, type PaletteId } from './palettes';

export const NUMERIC_KEYS = [
  'intensity', 'sensitivity', 'particles', 'speed', 'rotation', 'bloom',
  'saturation', 'zoom', 'bassGain', 'midGain', 'trebleGain',
] as const;
export type NumericKey = (typeof NUMERIC_KEYS)[number];

export interface Range { min: number; max: number; step: number; initial: number }

export const RANGES: Record<NumericKey, Range> = {
  intensity: { min: 0, max: 2, step: 0.01, initial: 1 },
  sensitivity: { min: 0, max: 2, step: 0.01, initial: 1 },
  particles: { min: 0.1, max: 1.5, step: 0.01, initial: 1 },
  speed: { min: 0, max: 2, step: 0.01, initial: 1 },
  rotation: { min: 0, max: 2, step: 0.01, initial: 1 },
  bloom: { min: 0, max: 2, step: 0.01, initial: 1 },
  saturation: { min: 0, max: 2, step: 0.01, initial: 1 },
  zoom: { min: 0.5, max: 2, step: 0.01, initial: 1 },
  bassGain: { min: 0, max: 2, step: 0.01, initial: 1 },
  midGain: { min: 0, max: 2, step: 0.01, initial: 1 },
  trebleGain: { min: 0, max: 2, step: 0.01, initial: 1 },
};

export const PRESET_IDS = PALETTE_IDS;
export type PresetId = PaletteId;

export const QUALITY_SETTINGS = ['auto', 'low', 'medium', 'high'] as const;
export type QualitySetting = (typeof QUALITY_SETTINGS)[number];
export type QualityTier = Exclude<QualitySetting, 'auto'>;

export const LOCALES = ['es', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

export const MOTION_SETTINGS = ['system', 'reduced', 'full'] as const;
export type MotionSetting = (typeof MOTION_SETTINGS)[number];

export interface Settings extends Record<NumericKey, number> {
  palette: PaletteId;
  /** `null` cuando el usuario se ha apartado del preset. */
  preset: PresetId | null;
  quality: QualitySetting;
  motion: MotionSetting;
  locale: Locale;
  volume: number;
  muted: boolean;
  mode: string;
}

const detectLocale = (): Locale =>
  typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('es') === false
    ? 'en'
    : 'es';

export const createDefaults = (): Settings => ({
  ...(Object.fromEntries(NUMERIC_KEYS.map((k) => [k, RANGES[k].initial])) as Record<NumericKey, number>),
  palette: 'cosmic',
  preset: 'cosmic',
  quality: 'auto',
  motion: 'system',
  locale: detectLocale(),
  volume: 0.8,
  muted: false,
  mode: 'reactive-sphere',
});

const oneOf = <T extends string>(list: readonly T[], value: unknown, fallback: T): T =>
  list.includes(value as T) ? (value as T) : fallback;

const numberIn = (value: unknown, min: number, max: number, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? clamp(value, min, max) : fallback;

/** Convierte cualquier dato almacenado en ajustes válidos, campo a campo. */
export const sanitizeSettings = (input: unknown): Settings => {
  const d = createDefaults();
  if (typeof input !== 'object' || input === null) return d;
  const raw = input as Record<string, unknown>;
  const out: Settings = {
    ...d,
    palette: oneOf(PALETTE_IDS, raw.palette, d.palette),
    preset: raw.preset === null ? null : oneOf(PRESET_IDS, raw.preset, 'cosmic'),
    quality: oneOf(QUALITY_SETTINGS, raw.quality, d.quality),
    motion: oneOf(MOTION_SETTINGS, raw.motion, d.motion),
    locale: oneOf(LOCALES, raw.locale, d.locale),
    volume: numberIn(raw.volume, 0, 1, d.volume),
    muted: typeof raw.muted === 'boolean' ? raw.muted : d.muted,
    mode: typeof raw.mode === 'string' ? raw.mode : d.mode,
  };
  for (const k of NUMERIC_KEYS) out[k] = numberIn(raw[k], RANGES[k].min, RANGES[k].max, RANGES[k].initial);
  return out;
};
