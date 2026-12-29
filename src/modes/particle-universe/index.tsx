import { useEffect, useMemo } from 'react';
import { BufferAttribute, BufferGeometry, Points } from 'three';
import type { QualityTier } from '@/settings/schema';
import { createRandom } from '@/utils/random';
import { useDisposable } from '@/utils/useDisposable';
import { PARTICLE_HEADROOM, useModeMaterial } from '../shared';
import type { ModeProps } from '../types';
import frag from './points.frag.glsl?raw';
import vert from './points.vert.glsl?raw';

const COUNT: Record<QualityTier, number> = { low: 12000, medium: 32000, high: 75000 };
const REFERENCE = 32000;

const createSeeds = (count: number): BufferGeometry => {
  const random = createRandom(42);
  const fill = (size: number): BufferAttribute =>
    new BufferAttribute(Float32Array.from({ length: count * size }, random), size);
  return new BufferGeometry().setAttribute('position', fill(3)).setAttribute('aExtra', fill(4));
};

const ParticleUniverse = ({ reveal, tier, density }: ModeProps) => {
  const uniforms = useMemo(() => ({ uGain: { value: 1 } }), []);
  const material = useModeMaterial(reveal, vert, frag, { glow: true, uniforms });
  const geometry = useDisposable(() => createSeeds(Math.round(COUNT[tier] * PARTICLE_HEADROOM)), [tier]);
  const points = useMemo(() => new Points(geometry, material), [geometry, material]);

  useEffect(() => {
    const count = Math.round(COUNT[tier] * density);
    geometry.setDrawRange(0, count);
    // Con menos partículas cada una brilla más: la luz total apenas cambia.
    uniforms.uGain.value = Math.min(2.2, Math.max(0.6, (REFERENCE / Math.max(1, count)) ** 0.45));
  }, [geometry, uniforms, tier, density]);

  return <primitive object={points} frustumCulled={false} />;
};

export default ParticleUniverse;
