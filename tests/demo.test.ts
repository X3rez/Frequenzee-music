import { expect, it } from 'vitest';
import { DEMO_RATE, DEMO_SECONDS, renderDemoLoop } from '@/audio/sources/demoLoop';

it('la demo se genera rápido, no satura y cierra el bucle sin chasquido', () => {
  const start = performance.now();
  const loop = renderDemoLoop();
  expect(performance.now() - start).toBeLessThan(1500);
  expect(loop.length).toBe(Math.ceil(DEMO_SECONDS * DEMO_RATE));
  let peak = 0;
  for (const v of loop) {
    if (Math.abs(v) > peak) peak = Math.abs(v);
  }
  expect(peak).toBeGreaterThan(0.4);
  expect(peak).toBeLessThan(1);
  expect(Math.abs(loop[0]! - loop.at(-1)!)).toBeLessThan(0.1);
});
