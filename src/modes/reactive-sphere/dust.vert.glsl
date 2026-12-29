#include <fz_signal>
#include <fz_common>
#include <fz_noise>
#include <field>

attribute vec4 aSeed;
varying float vLight;
varying float vTone;

void main() {
  vec3 n = position;
  // Cada mota gira a su ritmo alrededor de la esfera.
  n = rotateY(n, uTime * (0.03 + aSeed.x * 0.09) + uTreblePhase * 0.02 * aSeed.y);
  float h = field(n);

  // La mayoría se queda pegada a la superficie; unas pocas forman el halo.
  float halo = pow(aSeed.y, 5.0);
  float band = spectrumAt(aSeed.z);
  float lift = 0.025 + halo * 1.5 + band * (0.08 + halo * 0.7) * uIntensity;
  lift += uBeat * (0.03 + halo * 0.35) * uIntensity;
  float drift = snoise(n * 1.8 + aSeed.w * 4.0 + uTime * 0.15) * halo * 0.4;
  float r = 1.0 + h + lift + drift;
  // Entrada: las motas llegan desde lejos y se posan.
  float gather = mix(2.6 + aSeed.x * 5.0, 1.0, smoothstep(0.0, 0.9, uReveal));

  vec4 mv = modelViewMatrix * vec4(n * r * gather, 1.0);
  gl_Position = projectionMatrix * mv;
  float twinkle = pow(0.5 + 0.5 * sin(uTreblePhase * 5.0 + aSeed.w * FZ_TAU), 6.0);
  // Color por posición, no al azar: el halo se lee como una sola materia.
  vTone = clamp(h * 1.8 + 0.15 + halo * 0.75 + band * 0.2, 0.0, 1.0);
  vLight = (0.14 + band * 0.5 + twinkle * uTreble * 1.3) * mix(0.9, 0.45, halo) * smoothstep(0.0, 0.5, uReveal);
  float size = mix(2.6, 7.0, pow(aSeed.w, 6.0)) * (1.0 + twinkle * uTreble * 0.9);
  gl_PointSize = clamp(size * uPixelRatio * 6.0 / -mv.z, 2.0, 14.0 * uPixelRatio);
}
