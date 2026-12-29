import { useSyncExternalStore } from 'react';
import { useSettings } from '@/state/settingsStore';

const query = window.matchMedia('(prefers-reduced-motion: reduce)');
const subscribe = (cb: () => void): (() => void) => {
  query.addEventListener('change', cb);
  return () => query.removeEventListener('change', cb);
};

/** Lectura puntual, para el bucle de render. */
export const isMotionReduced = (): boolean => {
  const { motion } = useSettings.getState();
  return motion === 'system' ? query.matches : motion === 'reduced';
};

export const useReducedMotion = (): boolean => {
  const system = useSyncExternalStore(subscribe, () => query.matches);
  const motion = useSettings((s) => s.motion);
  return motion === 'system' ? system : motion === 'reduced';
};
