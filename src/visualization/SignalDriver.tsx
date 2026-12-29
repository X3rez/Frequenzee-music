import { useFrame } from '@react-three/fiber';
import { audioFrame } from '@/analysis/AudioFrame';
import { analyzer } from '@/audio';
import { useSettings } from '@/state/settingsStore';
import { writeSignal } from './signalUniforms';
import { isMotionReduced } from './useReducedMotion';

/** Analiza el audio y publica la señal antes de que se actualice ningún modo. */
export const SignalDriver = (): null => {
  useFrame(({ gl }, dt) => {
    const settings = useSettings.getState();
    analyzer.update(dt, settings, isMotionReduced());
    writeSignal(audioFrame, settings, gl.getPixelRatio(), Math.min(dt, 0.1));
  }, -100);
  return null;
};
