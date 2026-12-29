import type { Settings } from '@/settings/schema';
import { approach, clamp, damp } from '@/utils/math';
import { type AudioFrame, SPECTRUM_BANDS, WAVE_POINTS } from './AudioFrame';
import { BAND_LIMITS, decibelsToMagnitude, logSpectrum, rangeLevel, rms } from './bands';
import { BeatDetector } from './beatDetector';
import { Envelope, Pulse, RateLimiter } from './envelopes';
import { Normalizer } from './normalizer';

export const FFT_SLOW = 4096;
export const FFT_FAST = 1024;
/** Tres destellos por segundo es el máximo seguro (WCAG 2.3.1). */
export const FLASH_INTERVAL = 0.34;

/** Lo que el análisis necesita de una fuente de audio. */
export interface SignalInput {
  readonly sampleRate: number;
  /** 0 cuando hay sonido; 1 cuando no hay fuente y la escena debe respirar sola. */
  readonly ambient: number;
  readSpectrum(out: Float32Array<ArrayBuffer>): boolean;
  readFast(spectrum: Float32Array<ArrayBuffer>, wave: Float32Array<ArrayBuffer>): boolean;
}

export type AnalysisSettings = Pick<
  Settings,
  'sensitivity' | 'bassGain' | 'midGain' | 'trebleGain' | 'speed' | 'rotation'
>;

export class Analyzer {
  private readonly slowDb = new Float32Array(FFT_SLOW / 2);
  private readonly slow = new Float32Array(FFT_SLOW / 2);
  private readonly fastDb = new Float32Array(FFT_FAST / 2);
  private readonly fast = new Float32Array(FFT_FAST / 2);
  private readonly rawWave = new Float32Array(FFT_FAST);
  private readonly bands = new Float32Array(SPECTRUM_BANDS);

  private readonly bassNorm = new Normalizer(9, 1.4);
  private readonly midNorm = new Normalizer(9, 1.25);
  private readonly trebleNorm = new Normalizer(9, 1.1);
  private readonly loudNorm = new Normalizer(16, 1.2);
  private readonly spectrumNorm = new Normalizer(6, 1);

  private readonly bassEnv = new Envelope(0.03, 0.26);
  private readonly midEnv = new Envelope(0.05, 0.22);
  private readonly trebleEnv = new Envelope(0.02, 0.12);
  private readonly energyEnv = new Envelope(0.12, 0.5);
  private readonly longEnv = new Envelope(3.5, 5);
  private readonly beatPulse = new Pulse(0.035, 0.22);
  private readonly flashPulse = new Pulse(0.07, 0.3);
  private readonly flashLimit = new RateLimiter(FLASH_INTERVAL);
  private readonly detector = new BeatDetector();
  private ambient = 1;
  private clock = 0;

  constructor(private readonly input: SignalInput, readonly frame: AudioFrame) {}

  update(rawDt: number, settings: AnalysisSettings, reducedMotion: boolean): void {
    // Al volver de otra pestaña `dt` puede valer minutos.
    const dt = clamp(rawDt, 0.001, 0.1);
    const { input, frame } = this;
    this.clock += dt;
    this.ambient = damp(this.ambient, input.ambient, 0.9, dt);

    const live = input.readSpectrum(this.slowDb) && input.readFast(this.fastDb, this.rawWave);
    if (live) {
      decibelsToMagnitude(this.slowDb, this.slow);
      decibelsToMagnitude(this.fastDb, this.fast);
    } else {
      this.slow.fill(0);
      this.fast.fill(0);
      this.rawWave.fill(0);
    }

    const binHz = input.sampleRate / FFT_SLOW;
    const bass = rangeLevel(this.slow, binHz, ...BAND_LIMITS.bass);
    const mid = rangeLevel(this.slow, binHz, ...BAND_LIMITS.mid);
    const treble = rangeLevel(this.slow, binHz, ...BAND_LIMITS.treble);
    const total = Math.hypot(bass, mid, treble);
    const amplitude = rms(this.rawWave);

    const a = this.ambient;
    const t = this.clock;
    const gain = settings.sensitivity;
    const level = (v: number, g: number, idle: number): number =>
      Math.min(1.5, v * gain * g) * (1 - a) + idle * a;

    frame.bass = this.bassEnv.update(
      level(this.bassNorm.update(bass, total * 0.12, dt), settings.bassGain, 0.3 + 0.16 * Math.sin(t * 0.7)), dt);
    frame.mid = this.midEnv.update(
      level(this.midNorm.update(mid, total * 0.08, dt), settings.midGain, 0.24 + 0.12 * Math.sin(t * 0.43 + 1.7)), dt);
    frame.treble = this.trebleEnv.update(
      level(this.trebleNorm.update(treble, total * 0.025, dt), settings.trebleGain, 0.16 + 0.08 * Math.sin(t * 0.9 + 4)), dt);
    frame.amplitude = amplitude;
    frame.energy = this.energyEnv.update(
      level(this.loudNorm.update(amplitude, 0, dt), 1, 0.22), dt);
    frame.energyLong = this.longEnv.update(frame.energy, dt);

    this.updateSpectrum(binHz, dt, gain, a, t);
    this.updateWave(gain, a, t, dt);
    this.updateBeat(dt, gain, reducedMotion);

    const speed = settings.speed * (reducedMotion ? 0.4 : 1);
    frame.time += dt * speed * (0.35 + frame.energy * 0.9);
    frame.bassPhase += dt * speed * (0.18 + frame.bass * 0.95);
    frame.midPhase += dt * speed * (0.2 + frame.mid * 1.1);
    frame.treblePhase += dt * speed * (0.3 + frame.treble * 1.6);
    frame.rotation += dt * settings.rotation * (reducedMotion ? 0.3 : 1) * (0.06 + frame.mid * 0.32);
    frame.evolution += dt * speed * (0.006 + frame.energyLong * 0.028);
  }

  private updateSpectrum(binHz: number, dt: number, gain: number, a: number, t: number): void {
    const out = this.frame.spectrum;
    logSpectrum(this.slow, binHz, this.bands);
    let peak = 0;
    for (let i = 0; i < SPECTRUM_BANDS; i++) if (this.bands[i]! > peak) peak = this.bands[i]!;
    // `scale` es el nivel de la banda más fuerte; el resto conserva su proporción.
    const scale = peak > 0 ? this.spectrumNorm.update(peak, 0, dt) / peak : 0;
    const up = approach(dt, 0.025);
    const down = approach(dt, 0.16);
    for (let i = 0; i < SPECTRUM_BANDS; i++) {
      const v = Math.min(1.5, Math.pow(this.bands[i]! * scale, 0.7) * gain);
      const idle = 0.16 + 0.12 * Math.sin(i * 0.31 + t * 0.8) * Math.sin(i * 0.11 - t * 0.37);
      const target = v * (1 - a) + idle * a;
      const current = out[i]!;
      out[i] = current + (target - current) * (target > current ? up : down);
    }
  }

  private updateWave(gain: number, a: number, t: number, dt: number): void {
    const out = this.frame.wave;
    const stride = this.rawWave.length / WAVE_POINTS;
    const ease = approach(dt, 0.03);
    for (let i = 0; i < WAVE_POINTS; i++) {
      const idle = 0.05 * Math.sin((i / WAVE_POINTS) * Math.PI * 6 + t * 1.2);
      const target = clamp(this.rawWave[i * stride]! * gain, -1, 1) * (1 - a) + idle * a;
      out[i] = out[i]! + (target - out[i]!) * ease;
    }
  }

  private updateBeat(dt: number, gain: number, reducedMotion: boolean): void {
    const { frame } = this;
    const lowBins = Math.max(2, Math.round(200 / (this.input.sampleRate / FFT_FAST)));
    this.flashLimit.tick(dt);
    if (this.detector.update(this.fast, lowBins, dt)) {
      frame.beatCount++;
      this.beatPulse.trigger();
      if (this.flashLimit.tryFire()) this.flashPulse.trigger();
    }
    const strength = Math.min(1.3, gain);
    frame.beat = this.beatPulse.update(dt) * strength * (reducedMotion ? 0.35 : 1);
    frame.flash = this.flashPulse.update(dt) * strength * (reducedMotion ? 0.15 : 1);
  }
}
