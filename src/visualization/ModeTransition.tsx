import { useThree } from '@react-three/fiber';
import gsap from 'gsap';
import { type ComponentType, useEffect, useRef, useState } from 'react';
import { type Group, HalfFloatType, WebGLRenderTarget } from 'three';
import type { ModeProps, VisualMode } from '@/modes/types';
import { useSettings } from '@/state/settingsStore';
import type { QualityLevel } from './quality';

interface Mounted {
  mode: VisualMode;
  Scene: ComponentType<ModeProps>;
  reveal: { value: number };
}

interface Props {
  mode: VisualMode;
  quality: QualityLevel;
  density: number;
  /** Cambia al empezar una fuente nueva: la escena se cierra y se vuelve a abrir. */
  cue: string;
  onShown: (mode: VisualMode) => void;
}

/**
 * Monta el modo entrante oculto, compila sus shaders mientras el saliente sigue
 * en pantalla y después encadena salida y entrada.
 */
export const ModeTransition = ({ mode, quality, density, cue, onShown }: Props) => {
  const [active, setActive] = useState<Mounted | null>(null);
  const [incoming, setIncoming] = useState<Mounted | null>(null);
  const incomingGroup = useRef<Group>(null);
  const activeRef = useRef<Mounted | null>(null);
  const { gl, camera, scene } = useThree();

  useEffect(() => {
    if (activeRef.current?.mode === mode) {
      // Vuelta al modo visible antes de completar el cambio.
      setIncoming(null);
      gsap.to(activeRef.current.reveal, { value: 1, duration: 0.9, ease: 'power2.out', overwrite: true });
      return;
    }
    let cancelled = false;
    void mode.load().then((module) => {
      if (!cancelled) setIncoming({ mode, Scene: module.default, reveal: { value: 0 } });
    }).catch(() => {
      // Sin red al pedir el modo: se queda el que está en pantalla.
      if (!cancelled && activeRef.current) useSettings.getState().patch({ mode: activeRef.current.mode.id });
    });
    return () => {
      cancelled = true;
    };
  }, [mode]);

  useEffect(() => {
    if (!incoming || !incomingGroup.current) return;
    let cancelled = false;
    const enter = (): void => {
      if (cancelled) return;
      activeRef.current = incoming;
      setActive(incoming);
      setIncoming(null);
      onShown(incoming.mode);
      gsap.to(incoming.reveal, { value: 1, duration: 1.8, ease: 'power3.out', overwrite: true });
    };
    // El compositor dibuja en un búfer lineal; compilar contra uno igual evita
    // que Three genere otra variante del shader en el primer frame visible.
    const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
    const previous = gl.getRenderTarget();
    gl.setRenderTarget(target);
    const compiled = gl.compileAsync(incomingGroup.current, camera, scene).catch(() => undefined);
    gl.setRenderTarget(previous);
    void compiled.then(() => {
      target.dispose();
      if (cancelled) return;
      const outgoing = activeRef.current;
      if (outgoing) gsap.to(outgoing.reveal, { value: 0, duration: 0.7, ease: 'power2.in', overwrite: true, onComplete: enter });
      else enter();
    });
    return () => {
      cancelled = true;
    };
  }, [incoming, gl, camera, scene, onShown]);

  const lastCue = useRef(cue);
  useEffect(() => {
    if (lastCue.current === cue) return;
    lastCue.current = cue;
    const current = activeRef.current;
    if (!current) return;
    gsap.timeline({ overwrite: true })
      .to(current.reveal, { value: 0.04, duration: 0.65, ease: 'power3.in' })
      .to(current.reveal, { value: 1, duration: 1.9, ease: 'expo.out' });
  }, [cue]);

  const render = (item: Mounted) => <item.Scene reveal={item.reveal} tier={quality.tier} density={density} />;
  return (
    <>
      {active && <group key={active.mode.id}>{render(active)}</group>}
      {incoming && (
        <group key={incoming.mode.id} ref={incomingGroup} visible={false}>
          {render(incoming)}
        </group>
      )}
    </>
  );
};
