import { useModeMaterial } from '../shared';
import type { ModeProps } from '../types';
import frag from './fluid.frag.glsl?raw';
import vert from './fluid.vert.glsl?raw';

const FULL_SCREEN = { parameters: { depthTest: false, depthWrite: false } };

const LiquidEnergy = ({ reveal }: ModeProps) => {
  const material = useModeMaterial(reveal, vert, frag, FULL_SCREEN);
  return (
    <mesh material={material} frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
};

export default LiquidEnergy;
