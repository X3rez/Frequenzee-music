import { Color, DataTexture, DataUtils, HalfFloatType, type IUniform, LinearFilter, RedFormat, RepeatWrapping } from 'three';
import { type AudioFrame, SPECTRUM_BANDS, WAVE_POINTS } from '@/analysis/AudioFrame';
import { PALETTES } from '@/settings/palettes';
import type { Settings } from '@/settings/schema';
import { approach, damp } from '@/utils/math';

const signalTexture = (width: number): DataTexture => {
  const texture = new DataTexture(new Uint16Array(width), width, 1, RedFormat, HalfFloatType);
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.wrapS = RepeatWrapping;
  return texture;
};

const spectrumTexture = signalTexture(SPECTRUM_BANDS);
const waveTexture = signalTexture(WAVE_POINTS);
const initial = PALETTES.cosmic;

/**
 * Un solo juego de uniforms para todos los shaders. Cada material los recibe por
 * referencia (`{ ...signalUniforms, uPropio }`), así que se escriben una vez.
 */
export const signalUniforms = {
  uTime: { value: 0 },
  uBass: { value: 0 },
  uMid: { value: 0 },
  uTreble: { value: 0 },
  uEnergy: { value: 0 },
  uEnergyLong: { value: 0 },
  uBeat: { value: 0 },
  uFlash: { value: 0 },
  uBassPhase: { value: 0 },
  uMidPhase: { value: 0 },
  uTreblePhase: { value: 0 },
  uRotation: { value: 0 },
  uEvolution: { value: 0 },
  uIntensity: { value: 1 },
  uPixelRatio: { value: 1 },
  uDeep: { value: new Color(initial.deep) },
  uLow: { value: new Color(initial.low) },
  uMidColor: { value: new Color(initial.mid) },
  uHigh: { value: new Color(initial.high) },
  uAccent: { value: new Color(initial.accent) },
  uSpectrum: { value: spectrumTexture },
  uWave: { value: waveTexture },
} satisfies Record<string, IUniform>;

const target = new Color();

const writeTexture = (texture: DataTexture, values: Float32Array): void => {
  const data = texture.image.data as Uint16Array;
  for (let i = 0; i < values.length; i++) data[i] = DataUtils.toHalfFloat(values[i]!);
  texture.needsUpdate = true;
};

export const writeSignal = (frame: AudioFrame, settings: Settings, pixelRatio: number, dt: number): void => {
  const u = signalUniforms;
  u.uTime.value = frame.time;
  u.uBass.value = frame.bass;
  u.uMid.value = frame.mid;
  u.uTreble.value = frame.treble;
  u.uEnergy.value = frame.energy;
  u.uEnergyLong.value = frame.energyLong;
  u.uBeat.value = frame.beat;
  u.uFlash.value = frame.flash;
  u.uBassPhase.value = frame.bassPhase;
  u.uMidPhase.value = frame.midPhase;
  u.uTreblePhase.value = frame.treblePhase;
  u.uRotation.value = frame.rotation;
  u.uEvolution.value = frame.evolution;
  u.uIntensity.value = damp(u.uIntensity.value, settings.intensity, 0.25, dt);
  u.uPixelRatio.value = pixelRatio;

  const palette = PALETTES[settings.palette];
  const ease = approach(dt, 0.45);
  u.uDeep.value.lerp(target.set(palette.deep), ease);
  u.uLow.value.lerp(target.set(palette.low), ease);
  u.uMidColor.value.lerp(target.set(palette.mid), ease);
  u.uHigh.value.lerp(target.set(palette.high), ease);
  u.uAccent.value.lerp(target.set(palette.accent), ease);

  writeTexture(spectrumTexture, frame.spectrum);
  writeTexture(waveTexture, frame.wave);
};
