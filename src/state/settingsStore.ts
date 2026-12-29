import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { PRESETS } from '@/settings/presets';
import type { PaletteId } from '@/settings/palettes';
import { createDefaults, type NumericKey, type PresetId, sanitizeSettings, type Settings } from '@/settings/schema';

interface SettingsStore extends Settings {
  setNumber(key: NumericKey, value: number): void;
  setPalette(palette: PaletteId): void;
  applyPreset(preset: PresetId): void;
  patch(patch: Partial<Pick<Settings, 'quality' | 'motion' | 'locale' | 'volume' | 'muted' | 'mode'>>): void;
  restore(): void;
}

/** Controles que un preset fija: al moverlos, el preset deja de estar activo. */
const PRESET_KEYS: ReadonlySet<NumericKey> = new Set(['intensity', 'speed', 'rotation', 'bloom', 'saturation']);

export const useSettings = create<SettingsStore>()(
  persist(
    (set) => ({
      ...createDefaults(),
      setNumber: (key, value) =>
        set((s) => ({ [key]: value, preset: PRESET_KEYS.has(key) ? null : s.preset }) as Partial<SettingsStore>),
      setPalette: (palette) => set({ palette, preset: null }),
      applyPreset: (preset) => set({ ...PRESETS[preset], preset }),
      patch: (patch) => set(patch),
      // El idioma, el volumen y el modo no son aspecto visual: se conservan.
      restore: () =>
        set((s) => ({ ...createDefaults(), locale: s.locale, volume: s.volume, muted: s.muted, mode: s.mode })),
    }),
    {
      name: 'frequenzee:settings',
      version: 1,
      migrate: (stored) => sanitizeSettings(stored) as SettingsStore,
      merge: (stored, current) => ({ ...current, ...sanitizeSettings(stored) }),
    },
  ),
);
