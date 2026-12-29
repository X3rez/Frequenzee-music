import { useFrame } from '@react-three/fiber';
import { EffectComposer } from '@react-three/postprocessing';
import {
  BlendFunction, BloomEffect, HueSaturationEffect, NoiseEffect, ToneMappingEffect, ToneMappingMode, VignetteEffect,
} from 'postprocessing';
import { HalfFloatType } from 'three';
import { audioFrame } from '@/analysis/AudioFrame';
import type { QualityTier } from '@/settings/schema';
import { useSettings } from '@/state/settingsStore';
import { damp } from '@/utils/math';
import { useDisposable } from '@/utils/useDisposable';

const BLOOM_LEVELS: Record<QualityTier, number> = { low: 4, medium: 6, high: 7 };

/** Todo el postproceso en una pasada fusionada: bloom, tono, viñeta y grano. */
export const Effects = ({ tier, samples }: { tier: QualityTier; samples: number }) => {
  const effects = useDisposable(() => {
    const bloom = new BloomEffect({
      mipmapBlur: true, levels: BLOOM_LEVELS[tier], luminanceThreshold: 0.5, luminanceSmoothing: 0.4, radius: 0.72, intensity: 1,
    });
    const color = new HueSaturationEffect({ saturation: 0 });
    const tone = new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC });
    const vignette = new VignetteEffect({ offset: 0.22, darkness: 0.72 });
    // Grano muy leve: rompe las bandas de los degradados oscuros.
    const grain = new NoiseEffect({ blendFunction: BlendFunction.SOFT_LIGHT });
    grain.blendMode.opacity.value = 0.22;
    const all = [bloom, color, tone, vignette, grain];
    return { bloom, color, tone, vignette, grain, dispose: () => all.forEach((effect) => effect.dispose()) };
  }, [tier]);

  useFrame((_, dt) => {
    const { bloom, saturation } = useSettings.getState();
    const glow = bloom * (0.55 + audioFrame.energy * 0.25 + audioFrame.flash * 0.3);
    effects.bloom.intensity = damp(effects.bloom.intensity, glow, 0.12, Math.min(dt, 0.1));
    // Por encima de 1 el efecto crece sin límite: se usa solo la mitad de su rango.
    const goal = saturation <= 1 ? saturation - 1 : (saturation - 1) * 0.5;
    effects.color.saturation = damp(effects.color.saturation, goal, 0.2, Math.min(dt, 0.1));
  });

  return (
    <EffectComposer multisampling={samples} frameBufferType={HalfFloatType}>
      <primitive object={effects.bloom} />
      <primitive object={effects.color} />
      <primitive object={effects.tone} />
      <primitive object={effects.vignette} />
      <primitive object={effects.grain} />
    </EffectComposer>
  );
};
