import { describe, expect, it } from 'vitest';
import { en } from '@/i18n/en';
import { es } from '@/i18n/es';
import { PALETTE_IDS, PALETTES } from '@/settings/palettes';
import { PRESETS } from '@/settings/presets';
import { createDefaults, NUMERIC_KEYS, PRESET_IDS, RANGES, sanitizeSettings } from '@/settings/schema';
import { formatTime, trackNameFromFile } from '@/utils/time';
import { AUTO_START, declineQuality, freshQuality, inclineQuality, LADDER, pixelRatioFor, resolveQuality } from '@/visualization/quality';

describe('ajustes guardados', () => {
  it.each([null, undefined, 'x', 42, []])('dato inservible (%s) vuelve a los valores iniciales', (raw) => {
    expect(sanitizeSettings(raw)).toEqual(createDefaults());
  });

  it('corrige campo a campo sin perder los válidos', () => {
    const s = sanitizeSettings({ bloom: 99, speed: 'rápido', zoom: NaN, palette: 'nope', saturation: 0.3, quality: 'low', preset: null });
    expect(s.bloom).toBe(RANGES.bloom.max);
    expect(s.speed).toBe(1);
    expect(s.zoom).toBe(1);
    expect(s.palette).toBe('cosmic');
    expect(s.saturation).toBe(0.3);
    expect(s.quality).toBe('low');
    expect(s.preset).toBeNull();
  });

  it('sobrevive a un viaje por JSON', () => {
    const s = { ...createDefaults(), palette: 'ocean' as const, volume: 0.35 };
    expect(sanitizeSettings(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });
});

it('los presets caen dentro de los rangos', () => {
  for (const id of PRESET_IDS) {
    const preset = PRESETS[id];
    for (const key of NUMERIC_KEYS) {
      if (!(key in preset)) continue;
      const v = preset[key as keyof typeof preset] as number;
      expect(v).toBeGreaterThanOrEqual(RANGES[key].min);
      expect(v).toBeLessThanOrEqual(RANGES[key].max);
    }
  }
});

it('las paletas usan colores hexadecimales completos', () => {
  for (const id of PALETTE_IDS) {
    const { name: _, ...colors } = PALETTES[id];
    for (const c of Object.values(colors)) expect(c).toMatch(/^#[0-9a-f]{6}$/);
  }
});

it('los dos idiomas tienen los mismos textos y ninguno vacío', () => {
  expect(Object.keys(en).sort()).toEqual(Object.keys(es).sort());
  for (const v of [...Object.values(es), ...Object.values(en)]) expect(v.trim()).not.toBe('');
});

it('la calidad automática baja sin saltos y no se sale de la escala', () => {
  for (let i = 1; i < LADDER.length; i++) expect(LADDER[i]!.megapixels).toBeGreaterThan(LADDER[i - 1]!.megapixels);
  expect(resolveQuality('auto', -5)).toBe(LADDER[0]);
  expect(resolveQuality('auto', 99)).toBe(LADDER.at(-1));
  expect(resolveQuality('high', 0).tier).toBe('high');
});

it('la calidad automática no vuelve al nivel que no se sostuvo', () => {
  let state = { step: 3, ceiling: LADDER.length - 1 };
  state = declineQuality(inclineQuality(state));
  expect(state).toEqual({ step: 3, ceiling: 3 });
  for (let i = 0; i < 5; i++) state = inclineQuality(state);
  expect(state.step).toBe(3);
  for (let i = 0; i < 9; i++) state = declineQuality(state);
  expect(state.step).toBe(0);
  // Lo aprendido evita repetir la prueba, pero no hunde a los demás modos.
  expect(freshQuality([])).toEqual({ step: AUTO_START, ceiling: LADDER.length - 1 });
  expect(freshQuality([state])).toEqual({ step: AUTO_START, ceiling: AUTO_START });
});

it('la resolución respeta el presupuesto de píxeles en cualquier pantalla', () => {
  for (const level of LADDER) {
    for (const [w, h, device] of [[390, 844, 3], [1536, 864, 1.25], [1920, 1080, 1], [3840, 2160, 1]] as const) {
      const ratio = pixelRatioFor(level, w, h, device);
      expect(ratio).toBeLessThanOrEqual(device);
      if (ratio > 0.4) expect(w * h * ratio * ratio).toBeLessThanOrEqual(level.megapixels * 1e6);
    }
  }
});

it('formatea tiempos y nombres', () => {
  expect(formatTime(0)).toBe('00:00');
  expect(formatTime(65.9)).toBe('01:05');
  expect(formatTime(3725)).toBe('1:02:05');
  expect(formatTime(Infinity)).toBe('--:--');
  expect(trackNameFromFile('Mi_tema.final.mp3')).toBe('Mi tema.final');
  expect(trackNameFromFile('.mp3')).toBe('.mp3');
});
