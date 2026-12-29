#include <fz_signal>
#include <fz_common>
#include <fz_palette>
uniform float uReveal;
varying vec2 vUv;

void main() {
  float r = length(vUv);
  float glow = pow(max(1.0 - r, 0.0), 2.6);
  vec3 color = mix(mix(uLow, uMidColor, glow), uAccent, pow(glow, 5.0) * 0.6);
  gl_FragColor = vec4(color * glow * (0.35 + uEnergy * 0.85 + uFlash * 0.25) * uReveal, 1.0);
}
