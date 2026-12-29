import gsap from 'gsap';
import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';

interface Props {
  show: boolean;
  /** Desplazamiento de entrada, en px. La salida usa la mitad. */
  x?: number;
  y?: number;
  delay?: number;
  className?: string;
  children: ReactNode;
}

/** Monta y desmonta con transición. Los hijos con `data-line` entran escalonados. */
export const Reveal = ({ show, x = 0, y = 0, delay = 0, className, children }: Props) => {
  const [mounted, setMounted] = useState(show);
  const ref = useRef<HTMLDivElement>(null);
  if (show && !mounted) setMounted(true);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const lines = el.querySelectorAll('[data-line]');
    const targets = lines.length > 0 ? lines : el;
    const ctx = gsap.context(() => {
      if (show) {
        gsap.set(el, { autoAlpha: 1 });
        gsap.fromTo(targets, { opacity: 0, x, y }, { opacity: 1, x: 0, y: 0, duration: 0.9, delay, stagger: 0.07, ease: 'expo.out', clearProps: 'transform' });
      } else {
        gsap.to(el, { autoAlpha: 0, duration: 0.35, ease: 'power2.in', onComplete: () => setMounted(false) });
        gsap.to(targets, { x: x / 2, y: y / 2, duration: 0.35, ease: 'power2.in' });
      }
    });
    return () => ctx.kill();
  }, [show, x, y, delay]);

  if (!mounted) return null;
  return (
    <div ref={ref} className={className} inert={!show}>
      {children}
    </div>
  );
};
