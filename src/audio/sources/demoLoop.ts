import { createRandom } from '@/utils/random';

/** 32 kHz bastan para llegar a los 16 kHz que mira el análisis. */
export const DEMO_RATE = 32000;
const BPM = 116;
const BEAT = 60 / BPM;
const BARS = 16;
export const DEMO_SECONDS = BARS * 4 * BEAT;

const TAU = Math.PI * 2;
/** Fundamentales de la progresión, un compás cada una (La m, Fa, Do, Sol). */
const ROOTS = [55, 43.65, 65.41, 49];
const CHORDS = [
  [220, 261.63, 329.63, 493.88],
  [174.61, 220, 261.63, 329.63],
  [196, 261.63, 329.63, 392],
  [196, 246.94, 293.66, 440],
];

type Voice = Float32Array;

const render = (seconds: number, sample: (t: number) => number): Voice => {
  const out = new Float32Array(Math.ceil(seconds * DEMO_RATE));
  for (let i = 0; i < out.length; i++) out[i] = sample(i / DEMO_RATE);
  return out;
};

/** Paso bajo de un polo aplicado dos veces, sobre la propia voz. */
const lowpass = (voice: Voice, hz: number): Voice => {
  const k = 1 - Math.exp((-TAU * hz) / DEMO_RATE);
  let a = 0;
  let b = 0;
  for (let i = 0; i < voice.length; i++) {
    a += (voice[i]! - a) * k;
    b += (a - b) * k;
    voice[i] = b;
  }
  return voice;
};

const kick = (): Voice => {
  let phase = 0;
  return render(0.4, (t) => {
    phase += (TAU * (46 + 110 * Math.exp(-t / 0.03))) / DEMO_RATE;
    return Math.sin(phase) * Math.exp(-t / 0.11) * Math.min(1, t / 0.002);
  });
};

/** Ruido sin graves: la diferencia con su propia versión filtrada. */
const hiss = (decay: number, cutoff: number, seed: number): Voice => {
  const random = createRandom(seed);
  const noise = render(decay * 6, () => random() * 2 - 1);
  const low = lowpass(noise.slice(), cutoff);
  return noise.map((v, i) => (v - low[i]!) * Math.exp(-i / DEMO_RATE / decay));
};

const bass = (hz: number): Voice =>
  render(0.26, (t) => {
    const x = Math.sin(TAU * hz * t) + 0.35 * Math.sin(TAU * hz * 2 * t);
    return x * Math.min(1, t / 0.006) * Math.exp(-t / 0.1);
  });

const pluck = (hz: number): Voice =>
  lowpass(render(0.3, (t) => (Math.sin(TAU * hz * t) > 0 ? 1 : -1) * Math.min(1, t / 0.004) * Math.exp(-t / 0.07)), 2600);

const pad = (chord: readonly number[], cutoff: number): Voice => {
  const length = BEAT * 4.4;
  const saw = (x: number): number => 2 * (x - Math.floor(x)) - 1;
  return lowpass(
    render(length, (t) => {
      let v = 0;
      for (const hz of chord) v += saw(hz * t) + 0.8 * saw(hz * 1.004 * t + 0.3);
      return v * Math.sin((Math.PI * t) / length) ** 0.8;
    }),
    cutoff,
  );
};

/** Compone el bucle: ambiente, entrada de batería, plenitud y respiro final. */
export const renderDemoLoop = (): Float32Array<ArrayBuffer> => {
  const mix = new Float32Array(Math.ceil(DEMO_SECONDS * DEMO_RATE));
  // Las colas que pasan del final suenan al principio: el bucle no se corta.
  const add = (voice: Voice, at: number, gain: number): void => {
    const start = Math.round(at * DEMO_RATE);
    for (let i = 0; i < voice.length; i++) {
      const j = (start + i) % mix.length;
      mix[j] = mix[j]! + voice[i]! * gain;
    }
  };

  const drum = kick();
  const snare = hiss(0.06, 1400, 11);
  const hat = hiss(0.03, 6500, 23);
  const tick = hiss(0.012, 8000, 37);
  const basses = ROOTS.map(bass);
  const plucks = CHORDS.map((chord) => chord.map((hz) => pluck(hz * 2)));
  const soft = CHORDS.map((chord) => pad(chord, 700));
  const open = CHORDS.map((chord) => pad(chord, 1700));

  for (let bar = 0; bar < BARS; bar++) {
    const start = bar * 4 * BEAT;
    const c = bar % 4;
    const drums = bar >= 2 && bar < 14;
    const full = bar >= 6 && bar < 14;
    add(full ? open[c]! : soft[c]!, start, 0.05);
    for (let step = 0; step < 16; step++) {
      const at = start + (step * BEAT) / 4;
      if (drums && step % 4 === 0) add(drum, at, 0.62);
      if (full && step % 8 === 4) add(snare, at, 0.22);
      if (bar >= 1 && step % 4 === 2) add(hat, at, 0.16);
      if (full && step % 2 === 1) add(tick, at, 0.1);
      if (drums && step % 4 !== 0 && step % 2 === 0) add(basses[c]!, at, 0.32);
      if (bar >= 4 && (step * 3) % 8 < 3) add(plucks[c]![(step + bar) % 4]!, at, 0.07);
    }
  }
  // Saturación suave en lugar de compresor.
  for (let i = 0; i < mix.length; i++) mix[i] = Math.tanh(mix[i]! * 1.15);
  return mix;
};
