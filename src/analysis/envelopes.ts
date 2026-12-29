import { damp } from '@/utils/math';

/** Suavizado con tiempos distintos de subida y de bajada, en segundos. */
export class Envelope {
  value = 0;
  constructor(private readonly attack: number, private readonly release: number) {}

  update(target: number, dt: number): number {
    this.value = damp(this.value, target, target > this.value ? this.attack : this.release, dt);
    return this.value;
  }
}

/** Pulso que sube en `rise` segundos y después decae con constante `decay`. */
export class Pulse {
  value = 0;
  private rising = 0;
  constructor(private readonly rise: number, private readonly decay: number) {}

  trigger(): void {
    this.rising = this.rise;
  }

  update(dt: number): number {
    if (this.rising > 0) {
      this.value = Math.min(1, this.value + dt / this.rise);
      this.rising -= dt;
    } else {
      this.value = damp(this.value, 0, this.decay, dt);
    }
    return this.value;
  }
}

/** Deja pasar como mucho un disparo por intervalo. */
export class RateLimiter {
  private elapsed = Infinity;
  constructor(private readonly minInterval: number) {}

  tick(dt: number): void {
    this.elapsed += dt;
  }

  tryFire(): boolean {
    if (this.elapsed < this.minInterval) return false;
    this.elapsed = 0;
    return true;
  }
}
