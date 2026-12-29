import { FFT_FAST, FFT_SLOW, type SignalInput } from '@/analysis/analyzer';
import { clamp } from '@/utils/math';
import { DemoSource } from './sources/demo';
import { FileSource } from './sources/file';
import { MicSource } from './sources/mic';
import { AudioError, type EngineState, type PlayableSource } from './types';

interface Graph {
  ctx: AudioContext;
  /** Punto común de análisis, anterior al volumen. */
  tap: GainNode;
  volume: GainNode;
  demoGate: GainNode;
  slow: AnalyserNode;
  fast: AnalyserNode;
}

const RESUME_TIMEOUT = 800;

/**
 * Único dueño del audio. No conoce React ni las visualizaciones: publica su
 * estado con `subscribe` y ofrece lecturas a quien analice la señal.
 */
export class AudioEngine implements SignalInput {
  private graph: Graph | null = null;
  private readonly file = new FileSource();
  private readonly mic = new MicSource();
  private demo: DemoSource | null = null;
  private listeners = new Set<(state: EngineState) => void>();
  /** Cada cambio de fuente invalida las operaciones asíncronas anteriores. */
  private request = 0;
  private hasFile = false;
  private fileName = '';
  private gain = 0.8;
  private current: EngineState = {
    source: 'none', status: 'idle', trackName: '', trackId: 0, duration: 0, demoAudible: false, pending: 'none',
  };

  constructor() {
    const el = this.file.element;
    const whenFile = (patch: () => Partial<EngineState>) => () => {
      if (this.current.source === 'file' && this.current.status !== 'loading') this.set(patch());
    };
    el.addEventListener('play', whenFile(() => ({ status: 'playing' })));
    el.addEventListener('pause', whenFile(() => ({ status: el.ended ? 'ended' : 'paused' })));
    el.addEventListener('ended', whenFile(() => ({ status: 'ended' })));
    el.addEventListener('durationchange', whenFile(() => ({ duration: el.duration })));
  }

  // --- estado -------------------------------------------------------------

  get state(): EngineState {
    return this.current;
  }

  subscribe(listener: (state: EngineState) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private set(patch: Partial<EngineState>): void {
    this.current = { ...this.current, ...patch };
    if (this.current.status !== 'loading') this.current.pending = 'none';
    this.listeners.forEach((listener) => listener(this.current));
  }

  get currentTime(): number {
    return this.playable?.currentTime ?? 0;
  }

  // --- señal --------------------------------------------------------------

  get sampleRate(): number {
    return this.graph?.ctx.sampleRate ?? 48000;
  }

  get ambient(): number {
    const { source, status } = this.current;
    if (source === 'none') return 1;
    return status === 'playing' || status === 'loading' ? 0 : 0.45;
  }

  readSpectrum(out: Float32Array<ArrayBuffer>): boolean {
    if (!this.graph) return false;
    this.graph.slow.getFloatFrequencyData(out);
    return true;
  }

  readFast(spectrum: Float32Array<ArrayBuffer>, wave: Float32Array<ArrayBuffer>): boolean {
    if (!this.graph) return false;
    this.graph.fast.getFloatFrequencyData(spectrum);
    this.graph.fast.getFloatTimeDomainData(wave);
    return true;
  }

  // --- fuentes ------------------------------------------------------------

  async loadFile(file: File): Promise<void> {
    const request = ++this.request;
    // El contexto debe despertarse antes de cualquier espera, dentro del gesto.
    const awake = this.wake();
    this.set({ status: 'loading', pending: 'file' });
    try {
      const loaded = await this.file.load(file, () => request === this.request);
      if (!loaded) return;
    } catch (error) {
      if (request === this.request) this.set({ status: this.settledStatus() });
      throw error;
    }
    this.stopOthers('file');
    this.hasFile = true;
    this.fileName = file.name;
    const running = await awake;
    if (request !== this.request) return;
    this.set({
      source: 'file', status: 'paused', trackName: file.name,
      trackId: this.current.trackId + 1, duration: this.file.duration,
    });
    if (!running) throw new AudioError('noticePressPlay');
    await this.playFile();
  }

  async startMic(): Promise<void> {
    const request = ++this.request;
    const awake = this.wake();
    this.set({ status: 'loading', pending: 'mic' });
    try {
      const { ctx, tap } = this.ensureGraph();
      const opened = await this.mic.open(ctx, tap, () => request === this.request, () => {
        this.stopLive();
        this.onNotice?.(new AudioError('noticeMicEnded'));
      });
      if (!opened) return;
      await awake;
    } catch (error) {
      if (request === this.request) this.set({ status: this.settledStatus() });
      throw error;
    }
    if (request !== this.request) return;
    this.stopOthers('mic');
    this.set({ source: 'mic', status: 'playing', trackName: '', trackId: this.current.trackId + 1, duration: 0 });
  }

  async startDemo(): Promise<void> {
    const request = ++this.request;
    const awake = this.wake();
    this.set({ status: 'loading', pending: 'demo' });
    try {
      const { ctx, tap, demoGate } = this.ensureGraph();
      this.demo ??= new DemoSource(ctx, [tap, demoGate]);
      this.demo.prepare();
      await awake;
    } catch {
      if (request !== this.request) return;
      this.set({ status: this.settledStatus() });
      throw new AudioError('noticeDemoFailed');
    }
    if (request !== this.request) return;
    this.stopOthers('demo');
    this.demo.seek(0);
    await this.demo.play();
    this.set({
      source: 'demo', status: 'playing', trackName: '',
      trackId: this.current.trackId + 1, duration: this.demo.duration,
    });
  }

  /** Sale del micrófono o de la demo y vuelve a la canción, si había una. */
  stopLive(): void {
    this.request++;
    this.mic.close();
    this.demo?.pause();
    if (this.hasFile) {
      this.set({
        source: 'file', status: 'paused', trackName: this.fileName,
        trackId: this.current.trackId + 1, duration: this.file.duration,
      });
    } else {
      this.set({ source: 'none', status: 'idle', trackName: '', duration: 0 });
    }
  }

  /** Avisos que no nacen de una acción del usuario, como desconectar el micrófono. */
  onNotice: ((error: AudioError) => void) | null = null;

  private stopOthers(keep: 'file' | 'mic' | 'demo'): void {
    if (keep !== 'file') this.file.pause();
    if (keep !== 'mic') this.mic.close();
    if (keep !== 'demo') this.demo?.pause();
  }

  /** Estado real de la fuente activa, para cuando una carga falla o se cancela. */
  private settledStatus(): EngineState['status'] {
    const { element } = this.file;
    switch (this.current.source) {
      case 'file':
        return element.ended ? 'ended' : element.paused ? 'paused' : 'playing';
      case 'demo':
        return this.demo?.playing ? 'playing' : 'paused';
      case 'mic':
        return 'playing';
      default:
        return 'idle';
    }
  }

  // --- transporte ---------------------------------------------------------

  private get playable(): PlayableSource | null {
    if (this.current.source === 'file') return this.file;
    return this.current.source === 'demo' ? this.demo : null;
  }

  async togglePlay(): Promise<void> {
    if (!this.playable) return;
    if (this.current.status === 'loading') {
      // P. ej. un permiso de micrófono sin contestar: la canción manda.
      this.request++;
      this.set({ status: this.settledStatus() });
    }
    const { status, source } = this.current;
    if (status === 'playing') {
      this.playable.pause();
      if (source === 'demo') this.set({ status: 'paused' });
      return;
    }
    await this.wake();
    if (source === 'file') {
      await this.playFile();
    } else {
      await this.demo?.play();
      this.set({ status: 'playing' });
    }
  }

  private async playFile(): Promise<void> {
    try {
      await this.file.play();
    } catch (error) {
      // Interrumpido por otra carga o por una pausa: no es un fallo.
      if (error instanceof DOMException && error.name === 'AbortError') return;
      if (error instanceof DOMException && error.name === 'NotAllowedError') throw new AudioError('noticePressPlay');
      throw new AudioError('noticeUnsupported');
    }
  }

  seek(seconds: number): void {
    const target = this.playable;
    if (!target || !Number.isFinite(target.duration)) return;
    target.seek(clamp(seconds, 0, Math.max(0, target.duration - 0.05)));
    if (this.current.status === 'ended') this.set({ status: 'paused' });
  }

  async restart(): Promise<void> {
    this.seek(0);
    if (this.current.status !== 'playing') await this.togglePlay();
  }

  setVolume(volume: number, muted: boolean): void {
    // Curva cuadrática: el oído percibe el volumen de forma logarítmica.
    this.gain = muted ? 0 : volume * volume;
    if (this.graph) {
      this.graph.volume.gain.setTargetAtTime(this.gain, this.graph.ctx.currentTime, 0.015);
    }
  }

  setDemoAudible(audible: boolean): void {
    if (this.graph) {
      this.graph.demoGate.gain.setTargetAtTime(audible ? 1 : 0, this.graph.ctx.currentTime, 0.03);
    }
    this.set({ demoAudible: audible });
  }

  // --- grafo --------------------------------------------------------------

  private ensureGraph(): Graph {
    if (this.graph) return this.graph;
    const ctx = new AudioContext();
    const tap = ctx.createGain();
    const volume = ctx.createGain();
    volume.gain.value = this.gain;
    volume.connect(ctx.destination);
    const demoGate = ctx.createGain();
    demoGate.gain.value = this.current.demoAudible ? 1 : 0;
    demoGate.connect(volume);
    // Salida muda: mantiene vivos los analizadores en todos los navegadores.
    const sink = ctx.createGain();
    sink.gain.value = 0;
    sink.connect(ctx.destination);
    const analyser = (fftSize: number): AnalyserNode => {
      const node = ctx.createAnalyser();
      node.fftSize = fftSize;
      node.smoothingTimeConstant = 0;
      tap.connect(node).connect(sink);
      return node;
    };
    this.graph = { ctx, tap, volume, demoGate, slow: analyser(FFT_SLOW), fast: analyser(FFT_FAST) };
    this.file.connect(ctx, [tap, volume]);
    return this.graph;
  }

  /** Reanuda el contexto. Devuelve `false` si el navegador exige otro gesto. */
  private async wake(): Promise<boolean> {
    const { ctx } = this.ensureGraph();
    if (ctx.state !== 'running') {
      await Promise.race([
        ctx.resume().catch(() => undefined),
        new Promise((resolve) => setTimeout(resolve, RESUME_TIMEOUT)),
      ]);
    }
    return (ctx.state as AudioContextState) === 'running';
  }

  dispose(): void {
    this.request++;
    this.mic.close();
    this.demo?.pause();
    this.file.dispose();
    void this.graph?.ctx.close();
    this.graph = null;
    this.demo = null;
    this.listeners.clear();
  }
}
