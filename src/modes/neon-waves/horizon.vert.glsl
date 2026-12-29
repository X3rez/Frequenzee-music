#include <fz_signal>
#include <fz_common>
#include <fz_ribbon>
uniform float uReveal;
varying float vSide;
varying float vX;

vec4 at(float x) {
  float taper = pow(max(sin(clamp(x, 0.0, 1.0) * FZ_PI), 0.0), 2.0);
  float y = 4.6;
  #ifndef IS_HALO
    y += waveAt(x) * 4.2 * taper * uIntensity;
  #endif
  return projectionMatrix * viewMatrix * vec4((x * 2.0 - 1.0) * 62.0 * uReveal, y, -58.0, 1.0);
}

void main() {
  vSide = position.y;
  vX = position.x;
  gl_Position = ribbon(at(position.x), at(position.x + 0.004), position.y, HALO);
}
