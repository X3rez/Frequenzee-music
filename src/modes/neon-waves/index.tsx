import { useFrame } from '@react-three/fiber';
import { useMemo } from 'react';
import { DataTexture, DataUtils, DoubleSide, HalfFloatType, LinearFilter, RedFormat } from 'three';
import { audioFrame, SPECTRUM_BANDS } from '@/analysis/AudioFrame';
import type { QualityTier } from '@/settings/schema';
import { useDisposable } from '@/utils/useDisposable';
import { createInstancedStrip, createStrip, useModeMaterial } from '../shared';
import type { ModeProps } from '../types';
import horizonFrag from './horizon.frag.glsl?raw';
import horizonVert from './horizon.vert.glsl?raw';
import lineFrag from './line.frag.glsl?raw';
import lineVert from './line.vert.glsl?raw';
import slopeFrag from './slope.frag.glsl?raw';
import slopeVert from './slope.vert.glsl?raw';
import terrain from './terrain.glsl?raw';

const ROWS = 128;
const ROWS_PER_UNIT = 20;
const LINES: Record<QualityTier, number> = { low: 60, medium: 84, high: 112 };
const COLUMNS: Record<QualityTier, number> = { low: 180, medium: 300, high: 380 };
const HALO = { parameters: { defines: { HALO: '0.16', IS_HALO: '' } }, glow: true };
const WIRE = { parameters: { defines: { HALO: '0.0028' } }, glow: true };

const withTerrain = (source: string): string => source.replace('#include <field>', terrain);

const NeonWaves = ({ reveal, tier }: ModeProps) => {
  // Anillo de espectros pasados: una fila por instante.
  const history = useDisposable(() => {
    const data = new Uint16Array(SPECTRUM_BANDS * ROWS);
    const texture = new DataTexture(data, SPECTRUM_BANDS, ROWS, RedFormat, HalfFloatType);
    texture.minFilter = LinearFilter;
    texture.magFilter = LinearFilter;
    return texture;
  }, []);
  const uniforms = useMemo(
    () => ({ uHistory: { value: history }, uScroll: { value: Math.floor(audioFrame.time * ROWS_PER_UNIT) } }),
    [history],
  );

  const line = useModeMaterial(reveal, withTerrain(lineVert), lineFrag, { glow: true, uniforms });
  const slope = useModeMaterial(reveal, withTerrain(slopeVert), slopeFrag, { uniforms, parameters: { side: DoubleSide } });
  const halo = useModeMaterial(reveal, horizonVert, horizonFrag, HALO);
  const wire = useModeMaterial(reveal, horizonVert, horizonFrag, WIRE);

  const rows = useDisposable(() => createInstancedStrip(COLUMNS[tier], LINES[tier], 1, (i) => [i]), [tier]);
  const horizon = useDisposable(() => createStrip(256), []);

  useFrame(() => {
    const next = audioFrame.time * ROWS_PER_UNIT;
    let row = Math.floor(uniforms.uScroll.value);
    const last = Math.floor(next);
    if (row === last && uniforms.uScroll.value !== 0) {
      uniforms.uScroll.value = next;
      return;
    }
    const data = history.image.data as Uint16Array;
    for (row = Math.max(row + 1, last - ROWS + 1); row <= last; row++) {
      const start = (row % ROWS) * SPECTRUM_BANDS;
      for (let i = 0; i < SPECTRUM_BANDS; i++) data[start + i] = DataUtils.toHalfFloat(audioFrame.spectrum[i]!);
    }
    history.needsUpdate = true;
    uniforms.uScroll.value = next;
  });

  return (
    <>
      <mesh geometry={rows} material={slope} frustumCulled={false} />
      <mesh geometry={horizon} material={halo} frustumCulled={false} />
      <mesh geometry={horizon} material={wire} frustumCulled={false} />
      <mesh geometry={rows} material={line} frustumCulled={false} />
    </>
  );
};

export default NeonWaves;
