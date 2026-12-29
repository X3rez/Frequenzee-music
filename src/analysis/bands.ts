export const BAND_LIMITS = {
  bass: [20, 250],
  mid: [250, 4000],
  treble: [4000, 16000],
} as const;

/** dBFS a magnitud lineal, sin asignar memoria. */
export const decibelsToMagnitude = (db: Float32Array, out: Float32Array): void => {
  for (let i = 0; i < db.length; i++) {
    const v = db[i]!;
    out[i] = v > -120 ? Math.pow(10, v / 20) : 0;
  }
};

/** Amplitud conjunta (raíz de la suma de cuadrados) entre dos frecuencias. */
export const rangeLevel = (mags: Float32Array, binHz: number, from: number, to: number): number => {
  const start = Math.max(1, Math.ceil(from / binHz));
  const end = Math.min(mags.length - 1, Math.ceil(to / binHz) - 1);
  let sum = 0;
  for (let i = start; i <= end; i++) sum += mags[i]! * mags[i]!;
  return Math.sqrt(sum);
};

/**
 * Reparte los bins en bandas logarítmicas de 30 Hz a 16 kHz. Abajo, donde hay
 * menos de un bin por banda, interpola para no dejar bandas vacías.
 */
export const logSpectrum = (mags: Float32Array, binHz: number, out: Float32Array): void => {
  const lo = 30;
  const hi = Math.min(16000, binHz * (mags.length - 1));
  const ratio = Math.pow(hi / lo, 1 / out.length);
  let from = lo;
  for (let b = 0; b < out.length; b++) {
    const to = from * ratio;
    const first = Math.ceil(from / binHz);
    const last = Math.ceil(to / binHz) - 1;
    let peak = 0;
    if (last < first) {
      const x = (from + to) / 2 / binHz;
      const i = Math.floor(x);
      const a = mags[i] ?? 0;
      peak = a + ((mags[i + 1] ?? a) - a) * (x - i);
    } else {
      for (let i = first; i <= last; i++) if (mags[i]! > peak) peak = mags[i]!;
    }
    // La música pierde energía hacia los agudos: compensa ~3 dB por octava.
    out[b] = peak * Math.sqrt(from / 250);
    from = to;
  }
};

export const rms = (samples: Float32Array): number => {
  let sum = 0;
  for (let i = 0; i < samples.length; i++) sum += samples[i]! * samples[i]!;
  return Math.sqrt(sum / samples.length);
};
