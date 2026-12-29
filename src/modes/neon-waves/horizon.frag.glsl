#include <fz_signal>
#include <fz_common>
#include <fz_palette>
uniform float uReveal;
varying float vSide;
varying float vX;

void main() {
  // La forma de onda en directo es la línea del horizonte.
  float s = max(1.0 - abs(vSide), 0.0);
  float ends = pow(max(sin(vX * FZ_PI), 0.0), 1.5);
  #ifdef IS_HALO
    vec3 color = mix(uLow, uMidColor, s) * pow(s, 2.5) * (0.12 + uEnergy * 0.3 + uFlash * 0.08);
  #else
    vec3 color = mix(uHigh, uAccent, 0.5) * s * (0.5 + uEnergy * 1.1);
  #endif
  gl_FragColor = vec4(color * ends * uReveal, 1.0);
}
