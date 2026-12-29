import type { VisualMode } from './types';

/** Para añadir un modo basta con crear su carpeta y sumar aquí su entrada. */
export const MODES: readonly VisualMode[] = [
  {
    id: 'particle-universe',
    name: 'Particle Universe',
    load: () => import('./particle-universe'),
    camera: { position: [0, 4.9, 8.4], target: [0, -0.2, 0], fov: 44, framing: 'object', sway: 1.2 },
    pixelScale: 1,
  },
  {
    id: 'reactive-sphere',
    name: 'Reactive Sphere',
    load: () => import('./reactive-sphere'),
    camera: { position: [0, 0, 6.2], target: [0, 0, 0], fov: 38, framing: 'object', sway: 1 },
    pixelScale: 1,
  },
  {
    id: 'neon-waves',
    name: 'Neon Waves',
    load: () => import('./neon-waves'),
    camera: { position: [0, 3.1, 8], target: [0, 1.1, -12], fov: 48, framing: 'space', sway: 1.4 },
    pixelScale: 1,
  },
  {
    id: 'hyperspace',
    name: 'Hyperspace',
    load: () => import('./hyperspace'),
    camera: { position: [0, 0, 4], target: [0, 0, -6], fov: 74, framing: 'space', sway: 0.7 },
    pixelScale: 1,
  },
  {
    id: 'liquid-energy',
    name: 'Liquid Energy',
    load: () => import('./liquid-energy'),
    camera: { position: [0, 0, 6], target: [0, 0, 0], fov: 45, framing: 'space', sway: 0.8 },
    pixelScale: 0.8,
  },
  {
    id: 'geometric-pulse',
    name: 'Geometric Pulse',
    load: () => import('./geometric-pulse'),
    camera: { position: [2.6, 2.4, 11], target: [0, 0, 0], fov: 40, framing: 'object', sway: 1.3 },
    pixelScale: 1,
  },
];

export const DEFAULT_MODE = 'reactive-sphere';

export const getMode = (id: string): VisualMode =>
  MODES.find((m) => m.id === id) ?? MODES.find((m) => m.id === DEFAULT_MODE)!;
