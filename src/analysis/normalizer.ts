import { damp, smoothstep } from '@/utils/math';

/** Por debajo de este nivel (~ −62 dBFS) se considera silencio. */
export const NOISE_GATE = 0.0008;

/**
 * Lleva un nivel a 0–1 respecto a su propio pico reciente, para que una grabación
 * suave mueva la escena tanto como una fuerte.
 */
export class Normalizer {
  private peak = 0;
  constructor(private readonly release = 9, private readonly gamma = 1.25) {}

  /** `floor` impide amplificar una banda que apenas suena en la mezcla. */
  update(level: number, floor: number, dt: number): number {
    this.peak = level > this.peak ? level : damp(this.peak, level, this.release, dt);
    const reference = Math.max(this.peak, floor, NOISE_GATE);
    const gate = smoothstep(NOISE_GATE, NOISE_GATE * 3, level);
    return Math.pow(Math.min(1, level / reference), this.gamma) * gate;
  }

  reset(): void {
    this.peak = 0;
  }
}
