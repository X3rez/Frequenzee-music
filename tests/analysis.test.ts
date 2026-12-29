import { describe, expect, it } from 'vitest';
import { Analyzer, FLASH_INTERVAL, type SignalInput } from '@/analysis/analyzer';
import { createAudioFrame, SPECTRUM_BANDS } from '@/analysis/AudioFrame';
import { logSpectrum, rangeLevel } from '@/analysis/bands';
import { Envelope, RateLimiter } from '@/analysis/envelopes';
import { Normalizer } from '@/analysis/normalizer';
import { createRandom } from '@/utils/random';

const RATE = 48000;
const SETTINGS = { sensitivity: 1, bassGain: 1, midGain: 1, trebleGain: 1, speed: 1, rotation: 1 };

type Tone = { hz: number; amp: number };

/** Analizador falso: espectro con el lóbulo de una ventana Blackman. */
const fakeInput = (tones: (t: number) => Tone[], clock: { t: number }): SignalInput => {
  const fill = (out: Float32Array): void => {
    const binHz = RATE / (out.length * 2);
    out.fill(-100);
    for (const { hz, amp } of tones(clock.t)) {
      const center = hz / binHz;
      for (let i = Math.max(0, Math.floor(center - 3)); i <= center + 3; i++) {
        const w = Math.cos((Math.min(1, Math.abs(i - center) / 3) * Math.PI) / 2) ** 2;
        if (w > 0) out[i] = Math.max(out[i]!, 20 * Math.log10(amp * w + 1e-9));
      }
    }
  };
  return {
    sampleRate: RATE,
    ambient: 0,
    readSpectrum: (out) => (fill(out), true),
    readFast: (spectrum, wave) => {
      fill(spectrum);
      wave.fill(0);
      for (const { hz, amp } of tones(clock.t)) {
        for (let i = 0; i < wave.length; i++) wave[i]! += amp * Math.sin((2 * Math.PI * hz * i) / RATE);
      }
      return true;
    },
  };
};

const run = (tones: (t: number) => Tone[], seconds: number, fps = 60, reduced = false) => {
  const clock = { t: 0 };
  const analyzer = new Analyzer(fakeInput(tones, clock), createAudioFrame());
  const flashes: number[] = [];
  let previous = 0;
  let rising = false;
  for (; clock.t < seconds; clock.t += 1 / fps) {
    analyzer.update(1 / fps, SETTINGS, reduced);
    const { flash } = analyzer.frame;
    if (flash > previous + 1e-6 && !rising) flashes.push(clock.t);
    rising = flash > previous + 1e-6;
    previous = flash;
  }
  return { frame: analyzer.frame, flashes };
};

describe('bandas', () => {
  it.each([
    ['bass', 60],
    ['mid', 1000],
    ['treble', 8000],
  ] as const)('un tono puro solo activa %s', (band, hz) => {
    const { frame } = run(() => [{ hz, amp: 0.4 }], 4);
    for (const other of ['bass', 'mid', 'treble'] as const) {
      if (other === band) expect(frame[other]).toBeGreaterThan(0.8);
      else expect(frame[other]).toBeLessThan(0.05);
    }
  });

  it('rangeLevel no cuenta el mismo bin en dos rangos contiguos', () => {
    const mags = new Float32Array(2048).fill(1);
    const binHz = RATE / 4096;
    const sq = (a: number, b: number) => rangeLevel(mags, binHz, a, b) ** 2;
    expect(sq(20, 250) + sq(250, 4000)).toBeCloseTo(sq(20, 4000), 3);
  });

  it('el espectro logarítmico no deja bandas vacías', () => {
    const out = new Float32Array(SPECTRUM_BANDS);
    logSpectrum(new Float32Array(2048).fill(0.5), RATE / 4096, out);
    expect(Math.min(...out)).toBeGreaterThan(0);
  });
});

describe('normalización', () => {
  it('una mezcla suave mueve la escena igual que una fuerte', () => {
    const quiet = run(() => [{ hz: 60, amp: 0.02 }], 4).frame.bass;
    const loud = run(() => [{ hz: 60, amp: 0.8 }], 4).frame.bass;
    expect(quiet).toBeCloseTo(loud, 1);
  });

  it('el silencio y el ruido de fondo quedan en cero', () => {
    const n = new Normalizer();
    for (let i = 0; i < 300; i++) n.update(0.0004, 0, 1 / 60);
    expect(n.update(0.0004, 0, 1 / 60)).toBe(0);
    // 8 s: deja terminar el fundido desde la respiración ambiental.
    const { frame } = run(() => [], 8);
    expect(frame.bass + frame.mid + frame.treble + frame.energy + frame.beat).toBeLessThan(0.01);
  });
});

describe('envolventes', () => {
  it('dan el mismo resultado a 30, 60 y 144 FPS', () => {
    const at = (fps: number): number => {
      const e = new Envelope(0.05, 0.3);
      for (let i = 0; i < fps * 0.2; i++) e.update(1, 1 / fps);
      for (let i = 0; i < fps * 0.3; i++) e.update(0, 1 / fps);
      return e.value;
    };
    expect(at(30)).toBeCloseTo(at(60), 2);
    expect(at(144)).toBeCloseTo(at(60), 1);
  });
});

describe('golpes', () => {
  const pulse = (bpm: number, hz: number) => (t: number): Tone[] => {
    const phase = t % (60 / bpm);
    return [{ hz, amp: 0.7 * Math.exp(-phase / 0.09) }];
  };

  it.each([30, 60, 144])('cuenta un bombo a 120 BPM a %i FPS', (fps) => {
    const { frame } = run(pulse(120, 60), 20, fps);
    expect(frame.beatCount).toBeGreaterThanOrEqual(37);
    expect(frame.beatCount).toBeLessThanOrEqual(41);
  });

  it('un tono sostenido no produce golpes', () => {
    expect(run(() => [{ hz: 60, amp: 0.5 }], 8).frame.beatCount).toBeLessThanOrEqual(1);
  });

  it('la luz nunca supera 3 destellos por segundo', () => {
    const { flashes } = run(pulse(300, 60), 12);
    expect(flashes.length).toBeGreaterThan(5);
    for (let i = 0; i + 3 < flashes.length; i++) {
      expect(flashes[i + 3]! - flashes[i]!).toBeGreaterThanOrEqual(1);
    }
  });

  it('RateLimiter respeta el intervalo', () => {
    const limiter = new RateLimiter(FLASH_INTERVAL);
    let fired = 0;
    for (let i = 0; i < 100; i++) {
      limiter.tick(0.1);
      if (limiter.tryFire()) fired++;
    }
    expect(fired).toBeLessThanOrEqual(30);
  });

  it('el movimiento reducido atenúa pulso y luz', () => {
    const peak = (reduced: boolean): number => run(pulse(120, 60), 10.05, 60, reduced).frame.flash;
    expect(peak(true)).toBeLessThan(peak(false) * 0.3);
  });
});

it('el azar con semilla es repetible y queda en 0–1', () => {
  const a = createRandom(3);
  const b = createRandom(3);
  for (let i = 0; i < 200; i++) {
    const v = a();
    expect(v).toBe(b());
    expect(v >= 0 && v < 1).toBe(true);
  }
});
