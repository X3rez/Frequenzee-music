import gsap from 'gsap';
import { useEffect, useRef } from 'react';
import { audioFrame } from '@/analysis/AudioFrame';
import { engine } from '@/audio';
import { useT } from '@/i18n/useT';
import { useSession } from '@/state/sessionStore';
import { formatTime } from '@/utils/time';

const CELLS = 720;
const LIVE_SECONDS = 30;
const PAPER = '236, 234, 228';
/** Separación de las marcas, en segundos: se elige la primera que quepa. */
const STEPS = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 1800];

/**
 * Barra de progreso como escala graduada. La energía de la canción queda
 * impresa según se escucha; lo que aún no ha sonado está sin exponer.
 */
export const SeekScale = () => {
  const t = useT();
  const canvas = useRef<HTMLCanvasElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const clock = useRef<HTMLSpanElement>(null);
  const trackId = useSession((s) => s.trackId);
  const source = useSession((s) => s.source);
  const duration = useSession((s) => s.duration);
  const seekable = Number.isFinite(duration) && duration > 0;

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const trace = new Float32Array(CELLS);
    const live = !seekable;
    let lastCell = -1;
    let elapsed = 0;
    let liveHead = 0;
    let lastText = '';
    let odd = false;
    const signal = getComputedStyle(document.documentElement);

    const record = (dt: number): number => {
      const level = Math.min(1, audioFrame.energy * 0.75 + audioFrame.beat * 0.3);
      if (live) {
        elapsed += dt;
        const cell = Math.floor((elapsed / LIVE_SECONDS) * CELLS);
        for (; liveHead < cell; liveHead++) trace[liveHead % CELLS] = level;
        return 1;
      }
      const progress = Math.min(1, engine.currentTime / duration);
      const cell = Math.min(CELLS - 1, Math.floor(progress * CELLS));
      if (engine.state.status === 'playing') {
        // Rellena los huecos de una canción corta, no los de un salto.
        const from = cell - lastCell > 0 && cell - lastCell < 12 ? lastCell + 1 : cell;
        for (let i = from; i <= cell; i++) trace[i] = Math.max(trace[i]!, level);
      }
      lastCell = cell;
      return progress;
    };

    const draw = (_: number, deltaMs: number): void => {
      const progress = record(deltaMs / 1000);
      odd = !odd;
      if (odd) return;
      const ratio = Math.min(2, window.devicePixelRatio);
      const width = el.clientWidth;
      const height = el.clientHeight;
      if (width === 0) return;
      if (el.width !== Math.round(width * ratio) || el.height !== Math.round(height * ratio)) {
        el.width = Math.round(width * ratio);
        el.height = Math.round(height * ratio);
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const base = height - 9;
      const accent = signal.getPropertyValue('--signal').trim() || '#fff';

      // Huella de energía.
      const spacing = 3;
      const bars = Math.floor(width / spacing);
      for (let b = 0; b < bars; b++) {
        const from = Math.floor((b / bars) * CELLS);
        const to = Math.max(from + 1, Math.floor(((b + 1) / bars) * CELLS));
        let level = 0;
        for (let c = from; c < to; c++) {
          const v = trace[live ? (c + liveHead) % CELLS : c]!;
          if (v > level) level = v;
        }
        if (level <= 0.01) continue;
        const played = b / bars <= progress;
        ctx.fillStyle = `rgba(${PAPER}, ${played ? 0.4 + level * 0.6 : 0.24})`;
        const h = Math.max(1, level * level * (base - 4));
        ctx.fillRect(b * spacing, base - h, 1, h);
      }

      // Regla.
      ctx.fillStyle = `rgba(${PAPER}, 0.28)`;
      ctx.fillRect(0, base, width, 1);
      const span = live ? LIVE_SECONDS : duration;
      const step = STEPS.find((s) => (s / span) * width >= 9) ?? 3600;
      for (let i = 0; i * step <= span; i++) {
        const major = i % 5 === 0;
        ctx.fillStyle = `rgba(${PAPER}, ${major ? 0.64 : 0.28})`;
        ctx.fillRect(Math.min(width - 1, Math.round(((i * step) / span) * width)), base + 1, 1, major ? 7 : 3);
      }

      if (!live) {
        ctx.fillStyle = `rgb(${PAPER})`;
        ctx.fillRect(0, base, progress * width, 1);
        ctx.fillStyle = accent;
        ctx.fillRect(Math.min(width - 1, progress * width), 0, 1.5, height);
      }

      const text = formatTime(live ? elapsed : engine.currentTime);
      if (text !== lastText) {
        lastText = text;
        if (clock.current) clock.current.textContent = text;
        if (input.current) {
          input.current.value = String(engine.currentTime);
          input.current.setAttribute('aria-valuetext', text);
        }
      }
    };
    gsap.ticker.add(draw);
    return () => gsap.ticker.remove(draw);
  }, [trackId, source, seekable, duration]);

  return (
    <div className="flex items-end gap-4">
      <span ref={clock} className="w-12 shrink-0 text-label">00:00</span>
      <div className="relative h-12 flex-1 has-[:focus-visible]:outline has-[:focus-visible]:outline-signal">
        <canvas ref={canvas} className="absolute inset-0 h-full w-full" aria-hidden />
        {seekable && (
          <input
            ref={input}
            type="range"
            className="seek-input"
            aria-label={t('seek')}
            min={0}
            max={duration}
            step={1}
            defaultValue={0}
            onInput={(e) => engine.seek(e.currentTarget.valueAsNumber)}
          />
        )}
      </div>
      <span className="w-12 shrink-0 text-right text-label text-dim">{seekable ? formatTime(duration) : ''}</span>
    </div>
  );
};
