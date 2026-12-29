const HISTORY_SECONDS = 1.2;
const CAPACITY = 256;

/**
 * Golpes aproximados: compara el aumento de energía (flujo espectral) con la
 * media y la dispersión del último segundo.
 */
export class BeatDetector {
  private readonly flux = new Float32Array(CAPACITY);
  private readonly step = new Float32Array(CAPACITY);
  private head = 0;
  private size = 0;
  private sinceBeat = Infinity;
  private previous: Float32Array | null = null;

  constructor(private readonly refractory = 0.2, private readonly k = 1.6) {}

  /** `mags` es el espectro rápido; `lowBins`, cuántos bins forman los graves. */
  update(mags: Float32Array, lowBins: number, dt: number): boolean {
    this.sinceBeat += dt;
    if (!this.previous || this.previous.length !== mags.length) {
      this.previous = new Float32Array(mags.length);
    }
    const prev = this.previous;
    let low = 0;
    let rest = 0;
    for (let i = 1; i < mags.length; i++) {
      const v = Math.log1p(mags[i]! * 60);
      const rise = v - prev[i]!;
      prev[i] = v;
      if (rise > 0) {
        if (i <= lowBins) low += rise;
        else rest += rise;
      }
    }
    const value = low / lowBins + (0.6 * rest) / (mags.length - lowBins);
    const isBeat = this.evaluate(value);
    this.push(value, dt);
    if (isBeat) this.sinceBeat = 0;
    return isBeat;
  }

  private evaluate(value: number): boolean {
    let mean = 0;
    let count = 0;
    let span = 0;
    for (let n = 0; n < this.size && span < HISTORY_SECONDS; n++) {
      const i = (this.head - 1 - n + CAPACITY) % CAPACITY;
      mean += this.flux[i]!;
      span += this.step[i]!;
      count++;
    }
    if (count < 8) return false;
    mean /= count;
    let variance = 0;
    for (let n = 0; n < count; n++) {
      const d = this.flux[(this.head - 1 - n + CAPACITY) % CAPACITY]! - mean;
      variance += d * d;
    }
    const threshold = mean + this.k * Math.sqrt(variance / count) + 0.06;
    return value > threshold && this.sinceBeat >= this.refractory;
  }

  private push(value: number, dt: number): void {
    this.flux[this.head] = value;
    this.step[this.head] = dt;
    this.head = (this.head + 1) % CAPACITY;
    this.size = Math.min(this.size + 1, CAPACITY);
  }
}
