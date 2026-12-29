export const PALETTE_IDS = [
  'cosmic', 'cyberpunk', 'aurora', 'inferno', 'monochrome', 'ocean', 'vaporwave',
] as const;
export type PaletteId = (typeof PALETTE_IDS)[number];

export interface Palette {
  name: string;
  /** Tinte del vacío: casi negro. */
  deep: string;
  /** Color de los graves, los medios y los agudos. */
  low: string;
  mid: string;
  high: string;
  /** Señal: crestas, destellos y acento de la interfaz. */
  accent: string;
}

export const PALETTES: Record<PaletteId, Palette> = {
  cosmic: { name: 'Cosmic', deep: '#05040f', low: '#2b2bd6', mid: '#8a3cf0', high: '#ef7ad8', accent: '#cfd2ff' },
  cyberpunk: { name: 'Cyberpunk', deep: '#04070a', low: '#ff1f5a', mid: '#f5e61a', high: '#12dcf0', accent: '#f8f27a' },
  aurora: { name: 'Aurora', deep: '#020a0a', low: '#0a8f6a', mid: '#3df0a0', high: '#8f6bff', accent: '#c4ffdf' },
  inferno: { name: 'Inferno', deep: '#0b0302', low: '#a80f08', mid: '#ff5312', high: '#ffb52e', accent: '#ffe3ae' },
  monochrome: { name: 'Monochrome', deep: '#050505', low: '#55585c', mid: '#a4a8ad', high: '#e4e6e8', accent: '#ffffff' },
  ocean: { name: 'Ocean', deep: '#01060d', low: '#0a3fb0', mid: '#0f93c9', high: '#45e6d2', accent: '#c6fbff' },
  vaporwave: { name: 'Vaporwave', deep: '#0a0410', low: '#7a3df0', mid: '#ff5fb4', high: '#5fdcff', accent: '#ffd0ec' },
};
