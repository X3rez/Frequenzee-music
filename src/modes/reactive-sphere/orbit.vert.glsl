#include <fz_signal>
#include <fz_common>
#include <fz_ribbon>
uniform float uReveal;
varying float vSample;
varying float vSide;

float sampleWave(float x) {
  // La forma de onda, cerrada en anillo: se atenúa donde se unen los extremos.
  return waveAt(x) * smoothstep(0.0, 0.25, sin(clamp(x, 0.0, 1.0) * FZ_PI));
}

vec4 orbitPoint(float x) {
  float r = 1.92 + uBass * 0.1 + sampleWave(x) * 0.42 * uIntensity;
  float a = x * FZ_TAU * uReveal + uRotation * 0.6;
  return projectionMatrix * modelViewMatrix * vec4(cos(a) * r, 0.0, sin(a) * r, 1.0);
}

void main() {
  vSample = sampleWave(position.x);
  vSide = position.y;
  vec4 here = orbitPoint(position.x);
  vec4 next = orbitPoint(position.x + 0.002);
  gl_Position = ribbon(here, next, position.y, 0.0032 + abs(vSample) * 0.003);
}
