import { AudioError, type PlayableSource } from '../types';

const EXTENSIONS = /\.(mp3|wav|ogg|oga|opus|m4a|aac|flac|webm)$/i;
const METADATA_TIMEOUT = 15000;

export const looksLikeAudio = (file: File): boolean =>
  file.type.startsWith('audio/') || EXTENSIONS.test(file.name);

/** Comprueba el archivo en un elemento aparte: si falla, la canción actual sigue sonando. */
const probe = (url: string): Promise<void> =>
  new Promise((resolve, reject) => {
    const el = new Audio();
    const finish = (error?: AudioError): void => {
      clearTimeout(timer);
      el.onloadedmetadata = null;
      el.onerror = null;
      el.removeAttribute('src');
      el.load();
      if (error) reject(error);
      else resolve();
    };
    const timer = setTimeout(() => finish(new AudioError('noticeUnsupported')), METADATA_TIMEOUT);
    el.preload = 'metadata';
    el.onloadedmetadata = () => finish();
    el.onerror = () => finish(new AudioError('noticeUnsupported'));
    el.src = url;
  });

export class FileSource implements PlayableSource {
  readonly element = new Audio();
  private node: MediaElementAudioSourceNode | null = null;
  private url: string | null = null;

  constructor() {
    this.element.preload = 'auto';
  }

  connect(ctx: AudioContext, destinations: AudioNode[]): void {
    if (this.node) return;
    this.node = ctx.createMediaElementSource(this.element);
    for (const d of destinations) this.node.connect(d);
  }

  /** `isCurrent` descarta la carga si el usuario ha elegido otro archivo entretanto. */
  async load(file: File, isCurrent: () => boolean): Promise<boolean> {
    if (!looksLikeAudio(file)) throw new AudioError('noticeNotAudio');
    const url = URL.createObjectURL(file);
    try {
      await probe(url);
    } catch (error) {
      URL.revokeObjectURL(url);
      if (!isCurrent()) return false;
      throw error;
    }
    if (!isCurrent()) {
      URL.revokeObjectURL(url);
      return false;
    }
    const previous = this.url;
    this.url = url;
    this.element.src = url;
    if (previous) URL.revokeObjectURL(previous);
    return true;
  }

  get currentTime(): number {
    return this.element.currentTime;
  }

  get duration(): number {
    return this.element.duration;
  }

  play(): Promise<void> {
    return this.element.play();
  }

  pause(): void {
    this.element.pause();
  }

  seek(seconds: number): void {
    this.element.currentTime = seconds;
  }

  dispose(): void {
    this.element.pause();
    this.node?.disconnect();
    this.node = null;
    this.element.removeAttribute('src');
    this.element.load();
    if (this.url) URL.revokeObjectURL(this.url);
    this.url = null;
  }
}
