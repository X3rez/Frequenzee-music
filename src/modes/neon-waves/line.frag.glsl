#include <fz_signal>
#include <fz_palette>
varying float vSide;
varying float vTone;
varying float vLight;

void main() {
  vec3 color = mix(paletteRamp(vTone), uAccent, clamp(vLight - 0.55, 0.0, 0.55));
  gl_FragColor = vec4(color * min(vLight, 1.1) * (1.0 - vSide * vSide) * 2.0, 1.0);
}
