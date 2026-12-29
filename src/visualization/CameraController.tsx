import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { PerspectiveCamera, Vector3 } from 'three';
import { audioFrame } from '@/analysis/AudioFrame';
import type { CameraRig } from '@/modes/types';
import { useSession } from '@/state/sessionStore';
import { useSettings } from '@/state/settingsStore';
import { damp } from '@/utils/math';
import { isMotionReduced } from './useReducedMotion';

const goal = new Vector3();
const offset = new Vector3();

/** Cámara de cada modo: encuadre, deriva lenta, paralaje del puntero y zoom. */
export const CameraController = ({ rig }: { rig: CameraRig }): null => {
  const look = useRef(new Vector3(...rig.target));
  const started = useRef(false);
  const shift = useRef({ x: 0, y: 0 });

  useFrame(({ camera, pointer, size }, rawDt) => {
    if (!(camera instanceof PerspectiveCamera)) return;
    const dt = Math.min(rawDt, 0.1);
    const calm = isMotionReduced() ? 0.15 : 1;
    const { zoom, speed } = useSettings.getState();
    const t = audioFrame.time * 0.22;
    const sway = rig.sway * calm * Math.min(1, speed + 0.2);

    goal.set(...rig.target);
    offset.set(...rig.position).sub(goal);
    // En vertical, aleja la cámara para que la figura quepa a lo ancho.
    const inside = rig.framing === 'space';
    const portrait = Math.max(1, 1.12 / (size.width / size.height));
    offset.multiplyScalar((inside ? 1 : portrait / zoom) * (1 - audioFrame.bass * 0.035 * calm));
    goal.add(offset);
    goal.x += (Math.sin(t) * 0.45 + pointer.x * 0.5) * sway;
    goal.y += (Math.sin(t * 0.73 + 1) * 0.3 + pointer.y * 0.3) * sway;

    if (!started.current) {
      shift.current.x = size.width >= 640 ? -size.width * 0.17 : 0;
      camera.position.copy(goal);
      started.current = true;
    }
    camera.position.x = damp(camera.position.x, goal.x, 0.6, dt);
    camera.position.y = damp(camera.position.y, goal.y, 0.6, dt);
    camera.position.z = damp(camera.position.z, goal.z, 0.45, dt);
    look.current.x = damp(look.current.x, rig.target[0], 0.5, dt);
    look.current.y = damp(look.current.y, rig.target[1], 0.5, dt);
    look.current.z = damp(look.current.z, rig.target[2], 0.5, dt);
    camera.lookAt(look.current);

    // Encuadre: deja sitio al título de inicio o al panel de ajustes.
    const { source, settingsOpen } = useSession.getState();
    const wide = size.width >= 640;
    const intro = source === 'none';
    const shiftX = wide ? (settingsOpen ? 170 : intro ? -size.width * 0.17 : 0) : 0;
    const shiftY = wide ? (intro ? size.height * 0.07 : size.height * 0.035) : size.height * (settingsOpen ? 0.24 : 0.07);
    shift.current.x = damp(shift.current.x, shiftX, 0.55, dt);
    shift.current.y = damp(shift.current.y, shiftY, 0.55, dt);
    camera.setViewOffset(size.width, size.height, shift.current.x, shift.current.y, size.width, size.height);
    const half = Math.tan((rig.fov * Math.PI) / 360) / (inside ? zoom : 1);
    camera.fov = damp(camera.fov, (Math.atan(half) * 360) / Math.PI, 0.5, dt);
    camera.updateProjectionMatrix();
  }, -50);
  return null;
};
