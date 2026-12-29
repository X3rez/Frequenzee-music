import { useEffect, useMemo } from 'react';
import {
  BoxGeometry, type BufferGeometry, IcosahedronGeometry, InstancedBufferAttribute, InstancedBufferGeometry, OctahedronGeometry,
} from 'three';
import type { QualityTier } from '@/settings/schema';
import { createRandom } from '@/utils/random';
import { useDisposable } from '@/utils/useDisposable';
import { PARTICLE_HEADROOM, useModeMaterial } from '../shared';
import type { ModeProps } from '../types';
import frag from './solid.frag.glsl?raw';
import vert from './solid.vert.glsl?raw';
import { withEdges } from './solids';

const COUNT: Record<QualityTier, number> = { low: 180, medium: 343, high: 729 };
const KINDS = 3;

const createShapes = (): BufferGeometry[] => [
  withEdges(new BoxGeometry(1.35, 1.35, 1.35)),
  withEdges(new OctahedronGeometry(1.15, 0)),
  withEdges(new IcosahedronGeometry(1, 0)),
];

/** Tres mallas instanciadas; la pieza `id` pertenece a la malla `id % 3`. */
const createSolids = (total: number) => {
  const random = createRandom(9);
  const seeds = Array.from({ length: total }, (_, id) => [id, random(), random(), random()]);
  const parts = createShapes().map((shape, kind) => {
    const geometry = new InstancedBufferGeometry();
    for (const name of ['position', 'normal', 'aEdge']) geometry.setAttribute(name, shape.getAttribute(name));
    const own = seeds.filter((_, id) => id % KINDS === kind);
    geometry.setAttribute('aSeed', new InstancedBufferAttribute(new Float32Array(own.flat()), 4));
    return geometry;
  });
  return { parts, dispose: () => parts.forEach((part) => part.dispose()) };
};

const GeometricPulse = ({ reveal, tier, density }: ModeProps) => {
  const uniforms = useMemo(() => ({ uCount: { value: 1 } }), []);
  const material = useModeMaterial(reveal, vert, frag, { uniforms });
  const solids = useDisposable(() => createSolids(Math.round(COUNT[tier] * PARTICLE_HEADROOM)), [tier]);

  useEffect(() => {
    const count = Math.max(KINDS, Math.round(COUNT[tier] * density));
    uniforms.uCount.value = count;
    solids.parts.forEach((part, kind) => {
      part.instanceCount = Math.ceil((count - kind) / KINDS);
    });
  }, [solids, uniforms, tier, density]);

  return solids.parts.map((geometry, kind) => (
    <mesh key={kind} geometry={geometry} material={material} frustumCulled={false} />
  ));
};

export default GeometricPulse;
