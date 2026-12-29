import { useCallback, useEffect, useRef, useState } from 'react';
import { useSession } from '@/state/sessionStore';
import { AUTO_START, type AutoState, declineQuality, freshQuality, inclineQuality } from './quality';

/** Compilar shaders o crear geometría da tirones que no dicen nada del equipo. */
const SCENE_GRACE_MS = 2500;
const STEP_GRACE_MS = 900;

/**
 * Nivel automático, recordado por modo: que uno sea pesado no penaliza al resto.
 * `enabled` es falso cuando el usuario fija la calidad a mano.
 */
export const useAutoQuality = (enabled: boolean, modeId: string, cue: string) => {
  const [states, setStates] = useState<Record<string, AutoState>>({});
  const settledAt = useRef(0);
  const step = states[modeId]?.step ?? AUTO_START;

  useEffect(() => {
    settledAt.current = performance.now() + STEP_GRACE_MS;
  }, [step]);
  useEffect(() => {
    settledAt.current = performance.now() + SCENE_GRACE_MS;
  }, [enabled, modeId, cue]);

  const change = useCallback((next: (state: AutoState) => AutoState) => {
    // Sin música la escena pesa menos: medir entonces daría un nivel optimista.
    if (!enabled || performance.now() < settledAt.current || useSession.getState().status !== 'playing') return;
    setStates((all) => ({ ...all, [modeId]: next(all[modeId] ?? freshQuality(Object.values(all))) }));
  }, [enabled, modeId]);

  const onDecline = useCallback(() => change(declineQuality), [change]);
  const onIncline = useCallback(() => change(inclineQuality), [change]);
  return { step, onDecline, onIncline };
};
