#include <fz_signal>
#include <fz_palette>
varying float vLight;
varying float vTone;

void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = pow(max(1.0 - d, 0.0), 1.6);
  vec3 color = mix(paletteRamp(vTone), uAccent, clamp(vLight - 0.6, 0.0, 0.7));
  gl_FragColor = vec4(color * vLight * a, a);
}
