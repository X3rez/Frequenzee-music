import type { ComponentType } from 'react';
import type { QualityTier } from '@/settings/schema';

export interface ModeProps {
  /** Uniform compartido 0–1 que anima la entrada y la salida del modo. */
  reveal: { value: number };
  tier: QualityTier;
  /** Fracción de partículas visibles: ajuste del usuario × rendimiento. */
  density: number;
}

export interface CameraRig {
  position: readonly [number, number, number];
  target: readonly [number, number, number];
  fov: number;
  /**
   * `object`: figura centrada; se aleja en pantallas verticales y el zoom acerca.
   * `space`: la cámara está dentro de la escena; el zoom cambia la óptica.
   */
  framing: 'object' | 'space';
  /** Cuánto se desplaza la cámara con el ratón y con la deriva lenta. */
  sway: number;
}

export interface VisualMode {
  id: string;
  name: string;
  load: () => Promise<{ default: ComponentType<ModeProps> }>;
  camera: CameraRig;
  /** Parte del presupuesto de píxeles que usa: menos de 1 si su shader es caro. */
  pixelScale: number;
}
