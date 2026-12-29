export const SPECTRUM_BANDS = 64;
export const WAVE_POINTS = 256;

/**
 * Lectura del sonido en el frame actual. Es un único objeto mutable: los modos
 * lo leen dentro de `useFrame` y nunca deben guardar copias en estado de React.
 */
export interface AudioFrame {
  /** Niveles suavizados, normalmente 0–1; con sensibilidad alta llegan a 1.5. */
  bass: number;
  mid: number;
  treble: number;
  /** Amplitud RMS sin normalizar. */
  amplitude: number;
  /** Intensidad general, a corto y a largo plazo. */
  energy: number;
  energyLong: number;
  /** Pulso de movimiento: 1 en el golpe y decae. */
  beat: number;
  /** Pulso de luz: como `beat`, limitado a 3 por segundo. */
  flash: number;
  beatCount: number;
  /** Fases acumuladas: crecen más deprisa cuanto más suena su banda. */
  time: number;
  bassPhase: number;
  midPhase: number;
  treblePhase: number;
  rotation: number;
  /** Avance lento de la forma visual a lo largo de la canción. */
  evolution: number;
  /** 64 bandas logarítmicas, 0–1. */
  spectrum: Float32Array;
  /** Forma de onda, −1 a 1. */
  wave: Float32Array;
}

export const createAudioFrame = (): AudioFrame => ({
  bass: 0, mid: 0, treble: 0, amplitude: 0, energy: 0, energyLong: 0,
  beat: 0, flash: 0, beatCount: 0,
  time: 0, bassPhase: 0, midPhase: 0, treblePhase: 0, rotation: 0, evolution: 0,
  spectrum: new Float32Array(SPECTRUM_BANDS),
  wave: new Float32Array(WAVE_POINTS),
});

export const audioFrame: AudioFrame = createAudioFrame();
