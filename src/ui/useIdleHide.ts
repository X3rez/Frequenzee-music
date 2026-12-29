import { useEffect } from 'react';
import { useSession } from '@/state/sessionStore';

const IDLE_MS = 3000;

/** Retira la interfaz cuando suena música y nadie toca nada. */
export const useIdleHide = (): void => {
  useEffect(() => {
    let timer = 0;
    let overControls = false;

    const canHide = (): boolean => {
      const { status, settingsOpen, hidden } = useSession.getState();
      const focused = document.activeElement?.matches(':focus-visible') ?? false;
      return status === 'playing' && !settingsOpen && hidden === 'no' && !overControls && !focused;
    };
    const arm = (): void => {
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (canHide()) useSession.getState().setHidden('idle');
      }, IDLE_MS);
    };
    const wake = (): void => {
      if (useSession.getState().hidden === 'idle') useSession.getState().setHidden('no');
      arm();
    };
    const onMove = (e: PointerEvent): void => {
      // Chrome emite movimientos sin desplazamiento cuando cambia lo que hay debajo.
      if (e.movementX === 0 && e.movementY === 0) return;
      overControls = e.pointerType === 'mouse' && e.target instanceof Element && e.target.closest('button, input, nav') !== null;
      wake();
    };
    const onDown = (): void => {
      if (useSession.getState().hidden !== 'no') useSession.getState().setHidden('no');
      arm();
    };
    const onLeave = (): void => {
      overControls = false;
      arm();
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerdown', onDown);
    document.documentElement.addEventListener('pointerleave', onLeave);
    const stop = useSession.subscribe((state, previous) => {
      if (state.status !== previous.status || state.settingsOpen !== previous.settingsOpen) wake();
    });
    arm();
    return () => {
      clearTimeout(timer);
      stop();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, []);
};
