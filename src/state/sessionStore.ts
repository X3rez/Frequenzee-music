import { create } from 'zustand';
import { engine } from '@/audio';
import { AudioError, type EngineState } from '@/audio/types';
import type { MessageKey } from '@/i18n/es';

interface SessionStore extends EngineState {
  notice: { key: MessageKey; id: number } | null;
  settingsOpen: boolean;
  /** `idle`: vuelve al mover el ratón. `manual`: solo con H, Escape o clic. */
  hidden: 'no' | 'idle' | 'manual';
  webgl: boolean;
  notify(key: MessageKey): void;
  clearNotice(): void;
  setSettingsOpen(open: boolean): void;
  setHidden(hidden: SessionStore['hidden']): void;
  setWebgl(ok: boolean): void;
}

let noticeId = 0;

export const useSession = create<SessionStore>()((set) => ({
  ...engine.state,
  notice: null,
  settingsOpen: false,
  hidden: 'no',
  webgl: true,
  notify: (key) => set({ notice: { key, id: ++noticeId } }),
  clearNotice: () => set({ notice: null }),
  setSettingsOpen: (settingsOpen) => set({ settingsOpen }),
  setHidden: (hidden) => set({ hidden }),
  setWebgl: (webgl) => set({ webgl }),
}));

engine.subscribe((state) => useSession.setState(state));
engine.onNotice = (error) => useSession.getState().notify(error.messageKey);

/** Ejecuta una acción del motor y muestra al usuario los fallos previstos. */
export const runAudio = async (action: () => Promise<void>): Promise<void> => {
  useSession.getState().clearNotice();
  try {
    await action();
  } catch (error) {
    if (error instanceof AudioError) useSession.getState().notify(error.messageKey);
    else throw error;
  }
};
