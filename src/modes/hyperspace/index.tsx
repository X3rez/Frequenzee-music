import { useEffect, useMemo } from 'react';
import type { QualityTier } from '@/settings/schema';
import { createRandom } from '@/utils/random';
import { useDisposable } from '@/utils/useDisposable';
import { createInstancedStrip, PARTICLE_HEADROOM, useModeMaterial } from '../shared';
import type { ModeProps } from '../types';
import coreFrag from './core.frag.glsl?raw';
import coreVert from './core.vert.glsl?raw';
import ringsFrag from './rings.frag.glsl?raw';
import ringsVert from './rings.vert.glsl?raw';
import streaksFrag from './streaks.frag.glsl?raw';
import streaksVert from './streaks.vert.glsl?raw';
import tunnel from './tunnel.glsl?raw';

const STREAKS: Record<QualityTier, number> = { low: 1600, medium: 4200, high: 9000 };
const RINGS: Record<QualityTier, number> = { low: 16, medium: 24, high: 32 };
const DEPTH = 90;

const withTunnel = (source: string): string => source.replace('#include <field>', tunnel);

const Hyperspace = ({ reveal, tier, density }: ModeProps) => {
  const spacing = useMemo(() => ({ uSpacing: { value: 1 } }), []);
  spacing.uSpacing.value = DEPTH / RINGS[tier];

  const streaksMaterial = useModeMaterial(reveal, withTunnel(streaksVert), streaksFrag, { glow: true });
  const ringsMaterial = useModeMaterial(reveal, withTunnel(ringsVert), ringsFrag, { glow: true, uniforms: spacing });
  const coreMaterial = useModeMaterial(reveal, withTunnel(coreVert), coreFrag, { glow: true });

  const streaks = useDisposable(() => {
    const random = createRandom(21);
    return createInstancedStrip(2, Math.round(STREAKS[tier] * PARTICLE_HEADROOM), 4, () => [random(), random(), random(), random()]);
  }, [tier]);
  const rings = useDisposable(() => createInstancedStrip(241, RINGS[tier], 1, (i) => [i]), [tier]);

  useEffect(() => {
    streaks.instanceCount = Math.round(STREAKS[tier] * density);
  }, [streaks, tier, density]);

  return (
    <>
      <mesh material={coreMaterial} frustumCulled={false}>
        <planeGeometry args={[2, 2]} />
      </mesh>
      <mesh geometry={rings} material={ringsMaterial} frustumCulled={false} />
      <mesh geometry={streaks} material={streaksMaterial} frustumCulled={false} />
    </>
  );
};

export default Hyperspace;
