#include <fz_signal>
#include <fz_palette>
varying float vLight;
varying float vTone;
varying vec2 vUv;

void main() {
  float edge = 1.0 - vUv.y * vUv.y;
  float body = (1.0 - vUv.x) * smoothstep(0.0, 0.08, vUv.x + 0.04);
  vec3 color = mix(paletteRamp(vTone), uAccent, clamp(vLight - 0.5, 0.0, 0.6));
  gl_FragColor = vec4(color * vLight * edge * body * 1.7, 1.0);
}
