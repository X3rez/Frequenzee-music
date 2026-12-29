import type { PaletteId } from './palettes';
import type { PresetId } from './schema';

/** Un preset cambia el aspecto; no toca las sensibilidades ni la calidad. */
export interface Preset {
  palette: PaletteId;
  intensity: number;
  speed: number;
  rotation: number;
  bloom: number;
  saturation: number;
}

export const PRESETS: Record<PresetId, Preset> = {
  cosmic: { palette: 'cosmic', intensity: 1, speed: 1, rotation: 1, bloom: 1, saturation: 1 },
  cyberpunk: { palette: 'cyberpunk', intensity: 1.35, speed: 1.4, rotation: 1.2, bloom: 1.15, saturation: 1.15 },
  aurora: { palette: 'aurora', intensity: 0.85, speed: 0.6, rotation: 0.55, bloom: 1.25, saturation: 1 },
  inferno: { palette: 'inferno', intensity: 1.5, speed: 1.2, rotation: 0.8, bloom: 1.1, saturation: 1.1 },
  monochrome: { palette: 'monochrome', intensity: 1.1, speed: 0.8, rotation: 0.7, bloom: 0.6, saturation: 0 },
  ocean: { palette: 'ocean', intensity: 0.9, speed: 0.5, rotation: 0.4, bloom: 0.85, saturation: 1 },
  vaporwave: { palette: 'vaporwave', intensity: 0.95, speed: 0.75, rotation: 0.9, bloom: 1.35, saturation: 0.9 },
};
