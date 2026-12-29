import type { MessageKey } from '@/i18n/es';

export type SourceKind = 'none' | 'file' | 'mic' | 'demo';
export type PlaybackStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'ended';

export interface EngineState {
  source: SourceKind;
  status: PlaybackStatus;
  /** Nombre del archivo activo; vacío en micrófono y demo. */
  trackName: string;
  /** Cambia con cada pista nueva. */
  trackId: number;
  duration: number;
  demoAudible: boolean;
  /** Fuente que se está abriendo mientras `status` es `loading`. */
  pending: SourceKind;
}

/** Fallo previsto, con el mensaje que debe ver el usuario. */
export class AudioError extends Error {
  constructor(readonly messageKey: MessageKey) {
    super(messageKey);
    this.name = 'AudioError';
  }
}

/** Fuente con línea de tiempo: archivo o demo. */
export interface PlayableSource {
  readonly currentTime: number;
  readonly duration: number;
  play(): Promise<void>;
  pause(): void;
  seek(seconds: number): void;
}
