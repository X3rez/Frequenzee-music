import { useEffect, useRef } from 'react';
import { audioFrame } from '@/analysis/AudioFrame';
import { analyzer } from '@/audio';
import { PALETTES } from '@/settings/palettes';
import { useSettings } from '@/state/settingsStore';
import { isMotionReduced } from './useReducedMotion';

/** Osciloscopio en Canvas 2D para equipos sin WebGL 2. */
export const Fallback2D = () => {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    let raf = 0;
    let last = performance.now();
    const resize = (): void => {
      el.width = window.innerWidth;
      el.height = window.innerHeight;
    };
    const draw = (now: number): void => {
      raf = requestAnimationFrame(draw);
      const settings = useSettings.getState();
      analyzer.update((now - last) / 1000, settings, isMotionReduced());
      last = now;
      const { width, height } = el;
      const { spectrum, wave, bass, treble } = audioFrame;
      const palette = PALETTES[settings.palette];
      const radius = Math.min(width, height) * 0.24 * settings.zoom * (1 + bass * 0.15);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, width, height);
      ctx.translate(width / 2, height / 2);
      ctx.strokeStyle = palette.mid;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 128; i++) {
        const a = (i / 128) * Math.PI * 2 + audioFrame.rotation;
        const level = spectrum[i < 64 ? i : 127 - i]! * settings.intensity;
        const r = radius * (1.04 + level * 0.6);
        ctx.moveTo(Math.cos(a) * radius, Math.sin(a) * radius);
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.stroke();
      ctx.strokeStyle = palette.accent;
      ctx.globalAlpha = Math.min(1, 0.6 + treble * 0.4);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < wave.length; i++) {
        const x = (i / (wave.length - 1) - 0.5) * radius * 1.8;
        ctx.lineTo(x, wave[i]! * radius * 0.6 * settings.intensity);
      }
      ctx.stroke();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvas} className="fixed inset-0 h-full w-full" aria-hidden />;
};
