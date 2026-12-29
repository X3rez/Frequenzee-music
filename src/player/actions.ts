import { engine } from '@/audio';
import { looksLikeAudio } from '@/audio/sources/file';
import { runAudio, useSession } from '@/state/sessionStore';
import { useSettings } from '@/state/settingsStore';

export const openFiles = (files: FileList | File[]): void => {
  const list = Array.from(files);
  const file = list.find(looksLikeAudio) ?? list[0];
  if (!file) return;
  void runAudio(() => engine.loadFile(file));
  if (list.length > 1) useSession.getState().notify('noticeFirstOnly');
};

export const togglePlay = (): void => void runAudio(() => engine.togglePlay());
export const restart = (): void => void runAudio(() => engine.restart());
export const seekBy = (seconds: number): void => engine.seek(engine.currentTime + seconds);

export const toggleMic = (): void => {
  if (engine.state.source === 'mic') engine.stopLive();
  else void runAudio(() => engine.startMic());
};

export const toggleDemo = (): void => {
  if (engine.state.source === 'demo') engine.stopLive();
  else void runAudio(() => engine.startDemo());
};

export const changeVolume = (volume: number): void =>
  useSettings.getState().patch({ volume: Math.min(1, Math.max(0, volume)), muted: false });

export const toggleMute = (): void => {
  const { muted, patch } = useSettings.getState();
  patch({ muted: !muted });
};

export const toggleFullscreen = (): void => {
  if (document.fullscreenElement) void document.exitFullscreen();
  else void document.documentElement.requestFullscreen?.().catch(() => undefined);
};

// El volumen guardado manda desde el arranque.
const syncVolume = ({ volume, muted }: { volume: number; muted: boolean }): void => engine.setVolume(volume, muted);
syncVolume(useSettings.getState());
useSettings.subscribe(syncVolume);
