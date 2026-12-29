import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  BufferAttribute, BufferGeometry, type Group, IcosahedronGeometry, Mesh, Points,
} from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { audioFrame } from '@/analysis/AudioFrame';
import type { QualityTier } from '@/settings/schema';
import { createRandom } from '@/utils/random';
import { useDisposable } from '@/utils/useDisposable';
import { createStrip, PARTICLE_HEADROOM, useModeMaterial } from '../shared';
import type { ModeProps } from '../types';
import bodyFrag from './body.frag.glsl?raw';
import bodyVert from './body.vert.glsl?raw';
import dustFrag from './dust.frag.glsl?raw';
import dustVert from './dust.vert.glsl?raw';
import field from './field.glsl?raw';
import orbitFrag from './orbit.frag.glsl?raw';
import orbitVert from './orbit.vert.glsl?raw';

const DETAIL: Record<QualityTier, number> = { low: 30, medium: 48, high: 64 };
const DUST: Record<QualityTier, number> = { low: 3500, medium: 9000, high: 18000 };
const ORBIT_POINTS = 512;

const withField = (source: string): string => source.replace('#include <field>', field);

const createBody = (detail: number): BufferGeometry => {
  const raw = new IcosahedronGeometry(1, detail);
  raw.deleteAttribute('normal');
  raw.deleteAttribute('uv');
  const merged = mergeVertices(raw, 1e-5);
  raw.dispose();
  return merged;
};

const createDust = (count: number): BufferGeometry => {
  const random = createRandom(7);
  const position = new Float32Array(count * 3);
  const seed = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const y = random() * 2 - 1;
    const a = random() * Math.PI * 2;
    const r = Math.sqrt(1 - y * y);
    position.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3);
    seed.set([random(), random(), random(), random()], i * 4);
  }
  return new BufferGeometry()
    .setAttribute('position', new BufferAttribute(position, 3))
    .setAttribute('aSeed', new BufferAttribute(seed, 4));
};

const ReactiveSphere = ({ reveal, tier, density }: ModeProps) => {
  const group = useRef<Group>(null);
  const ring = useRef<Group>(null);

  const bodyMaterial = useModeMaterial(reveal, withField(bodyVert), bodyFrag);
  const dustMaterial = useModeMaterial(reveal, withField(dustVert), dustFrag, { glow: true });
  const orbitMaterial = useModeMaterial(reveal, orbitVert, orbitFrag, { glow: true });

  const body = useDisposable(() => createBody(DETAIL[tier]), [tier]);
  const dustGeometry = useDisposable(() => createDust(Math.round(DUST[tier] * PARTICLE_HEADROOM)), [tier]);
  const orbitGeometry = useDisposable(() => createStrip(ORBIT_POINTS), []);
  const dust = useMemo(() => new Points(dustGeometry, dustMaterial), [dustGeometry, dustMaterial]);
  const orbit = useMemo(() => new Mesh(orbitGeometry, orbitMaterial), [orbitGeometry, orbitMaterial]);

  useEffect(() => dustGeometry.setDrawRange(0, Math.round(DUST[tier] * density)), [dustGeometry, tier, density]);

  useFrame(() => {
    const turn = audioFrame.rotation;
    group.current?.rotation.set(Math.sin(turn * 0.4) * 0.35, turn, 0);
    ring.current?.rotation.set(0.42 + Math.sin(turn * 0.5) * 0.22, 0, -0.3 + Math.cos(turn * 0.37) * 0.2);
  });

  return (
    <>
      <group ref={group}>
        <mesh geometry={body} material={bodyMaterial} frustumCulled={false} />
        <primitive object={dust} frustumCulled={false} />
      </group>
      <group ref={ring}>
        <primitive object={orbit} frustumCulled={false} />
      </group>
    </>
  );
};

export default ReactiveSphere;
