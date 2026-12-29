export const clamp = (v: number, min: number, max: number): number =>
  v < min ? min : v > max ? max : v;

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export const smoothstep = (edge0: number, edge1: number, v: number): number => {
  const t = clamp((v - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Fracción de aproximación exponencial para `dt`, independiente de los FPS. */
export const approach = (dt: number, tau: number): number =>
  tau <= 0 ? 1 : 1 - Math.exp(-dt / tau);

export const damp = (current: number, target: number, tau: number, dt: number): number =>
  current + (target - current) * approach(dt, tau);
