import type { QualitySetting, QualityTier } from '@/settings/schema';

export interface QualityLevel {
  tier: QualityTier;
  /** Píxeles por píxel CSS, como máximo. */
  dpr: number;
  /** Millones de píxeles por frame: lo que de verdad limita a una GPU integrada. */
  megapixels: number;
  /** Muestras de antialiasing. */
  samples: 0 | 2 | 4;
  /** Fracción de las partículas del nivel. */
  density: number;
}

/** Peldaños del modo Auto: entre dos niveles baja antes la resolución. */
export const LADDER: readonly QualityLevel[] = [
  { tier: 'low', dpr: 0.75, megapixels: 0.5, samples: 0, density: 0.6 },
  { tier: 'low', dpr: 1, megapixels: 0.8, samples: 0, density: 1 },
  { tier: 'medium', dpr: 1.1, megapixels: 1.1, samples: 2, density: 0.75 },
  { tier: 'medium', dpr: 1.25, megapixels: 1.4, samples: 4, density: 1 },
  { tier: 'high', dpr: 1.5, megapixels: 2.1, samples: 2, density: 0.85 },
  { tier: 'high', dpr: 2, megapixels: 3.2, samples: 4, density: 1 },
];
export const AUTO_START = 3;

const FIXED: Record<QualityTier, QualityLevel> = { low: LADDER[1]!, medium: LADDER[3]!, high: LADDER[5]! };

export const resolveQuality = (setting: QualitySetting, autoStep: number): QualityLevel =>
  setting === 'auto' ? LADDER[Math.min(LADDER.length - 1, Math.max(0, autoStep))]! : FIXED[setting];

/** Densidad de píxeles que cabe en el presupuesto para una ventana de `width` × `height`. */
export const pixelRatioFor = (level: QualityLevel, width: number, height: number, deviceRatio: number, modeScale = 1): number => {
  const budget = Math.sqrt((level.megapixels * modeScale * 1e6) / Math.max(1, width * height));
  // Redondeo a pasos de 0.05: evita recrear los búferes por un píxel de diferencia.
  return Math.max(0.4, Math.floor(Math.min(level.dpr, deviceRatio, budget) * 20) / 20);
};

export interface AutoState {
  step: number;
  /** Nivel más alto que aún merece la pena probar. */
  ceiling: number;
}

/** Baja un peldaño y descarta el que no se sostuvo, para no volver a él en bucle. */
export const declineQuality = ({ step }: AutoState): AutoState => {
  const next = Math.max(0, step - 1);
  return { step: next, ceiling: next };
};

/**
 * Punto de partida de un modo que aún no se ha medido. Si otro ya demostró que el
 * equipo no sostiene los niveles altos, no repite la prueba.
 */
export const freshQuality = (known: readonly AutoState[]): AutoState => ({
  step: AUTO_START,
  ceiling: Math.max(AUTO_START, Math.min(LADDER.length - 1, ...known.map((state) => state.ceiling))),
});

export const inclineQuality = ({ step, ceiling }: AutoState): AutoState => ({ step: Math.min(ceiling, step + 1), ceiling });
