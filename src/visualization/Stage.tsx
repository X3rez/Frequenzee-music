import { PerformanceMonitor } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { useCallback, useState, useSyncExternalStore } from 'react';
import '@/shaders';
import { getMode } from '@/modes/registry';
import type { VisualMode } from '@/modes/types';
import { useSession } from '@/state/sessionStore';
import { useSettings } from '@/state/settingsStore';
import { CameraController } from './CameraController';
import { Effects } from './Effects';
import { ModeTransition } from './ModeTransition';
import { pixelRatioFor, type QualityLevel, resolveQuality } from './quality';
import { SignalDriver } from './SignalDriver';
import { useAutoQuality } from './useAutoQuality';

const subscribeToSize = (cb: () => void): (() => void) => {
  window.addEventListener('resize', cb);
  return () => window.removeEventListener('resize', cb);
};

/** Resolución del lienzo, recalculada al cambiar la ventana o la calidad. */
const usePixelRatio = (level: QualityLevel, scale: number): number =>
  useSyncExternalStore(subscribeToSize, () =>
    pixelRatioFor(level, window.innerWidth, window.innerHeight, window.devicePixelRatio, scale));

export const Stage = () => {
  const mode = getMode(useSettings((s) => s.mode));
  const setting = useSettings((s) => s.quality);
  const particles = useSettings((s) => s.particles);
  const cue = useSession((s) => `${s.source}:${s.trackId}`);
  const [shown, setShown] = useState<VisualMode>(mode);

  const auto = useAutoQuality(setting === 'auto', shown.id, cue);
  const quality = resolveQuality(setting, auto.step);
  const dpr = usePixelRatio(quality, shown.pixelScale);
  const onShown = useCallback((next: VisualMode) => setShown(next), []);

  return (
    <Canvas
      className="!fixed inset-0"
      dpr={dpr}
      gl={{ antialias: false, alpha: false, stencil: false, depth: false, powerPreference: 'high-performance' }}
      camera={{ position: [...shown.camera.position], fov: shown.camera.fov, near: 0.1, far: 200 }}
      onCreated={({ gl }) => gl.setClearColor('#000000', 1)}
      aria-hidden
    >
      <PerformanceMonitor
        bounds={() => [55, 58]}
        ms={250}
        iterations={6}
        threshold={0.6}
        onDecline={auto.onDecline}
        onIncline={auto.onIncline}
      />
      <SignalDriver />
      <CameraController rig={shown.camera} />
      <ModeTransition mode={mode} quality={quality} density={quality.density * particles} cue={cue} onShown={onShown} />
      <Effects tier={quality.tier} samples={quality.samples} />
    </Canvas>
  );
};
