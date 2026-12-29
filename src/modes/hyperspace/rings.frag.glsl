#include <fz_signal>
#include <fz_palette>
varying float vLight;
varying float vTone;
varying float vSide;

void main() {
  vec3 color = mix(paletteRamp(vTone), uAccent, clamp(vLight * 0.4, 0.0, 0.5));
  gl_FragColor = vec4(color * vLight * (1.0 - vSide * vSide) * 1.8, 1.0);
}
