import {
  AdditiveBlending, BufferAttribute, BufferGeometry, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry,
  type IUniform, ShaderMaterial, type ShaderMaterialParameters,
} from 'three';
import { useDisposable } from '@/utils/useDisposable';
import { signalUniforms } from '@/visualization/signalUniforms';
import type { ModeProps } from './types';

/** El deslizador de partículas llega a 1.5 sobre el presupuesto del nivel. */
export const PARTICLE_HEADROOM = 1.5;

interface MaterialOptions {
  /** Luz que se suma a la escena: aditivo y sin escribir profundidad. */
  glow?: boolean;
  /** Uniforms propios del modo. El objeto debe ser estable entre renders. */
  uniforms?: Record<string, IUniform>;
  parameters?: ShaderMaterialParameters;
}

/** Material conectado a la señal de audio y a la transición del modo. */
export const useModeMaterial = (
  reveal: ModeProps['reveal'],
  vertexShader: string,
  fragmentShader: string,
  { glow = false, uniforms, parameters }: MaterialOptions = {},
): ShaderMaterial =>
  useDisposable(
    () =>
      new ShaderMaterial({
        uniforms: { ...signalUniforms, uReveal: reveal, ...uniforms },
        vertexShader,
        fragmentShader,
        ...(glow && { transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide }),
        ...parameters,
      }),
    [reveal, uniforms],
  );

/** Cinta de `points` pares de vértices: x va de 0 a 1 a lo largo; y es el lado, ±1. */
export const createStrip = <T extends BufferGeometry>(points: number, geometry: T = new BufferGeometry() as T): T => {
  const position = new Float32Array(points * 6);
  const index: number[] = [];
  for (let i = 0; i < points; i++) {
    const x = i / (points - 1);
    position.set([x, -1, 0, x, 1, 0], i * 6);
    if (i > 0) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
  }
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setIndex(index);
  return geometry;
};

/** Repite una cinta `count` veces; cada copia recibe `size` valores en `aSeed`. */
export const createInstancedStrip = (points: number, count: number, size: number, seed: (i: number) => number[]): InstancedBufferGeometry => {
  const geometry = createStrip(points, new InstancedBufferGeometry());
  const seeds = new Float32Array(count * size);
  for (let i = 0; i < count; i++) seeds.set(seed(i), i * size);
  geometry.setAttribute('aSeed', new InstancedBufferAttribute(seeds, size));
  geometry.instanceCount = count;
  return geometry;
};
