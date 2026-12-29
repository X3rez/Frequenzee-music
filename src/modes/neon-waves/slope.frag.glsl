#include <fz_signal>
#include <fz_palette>
varying float vUp;
varying float vTone;
varying float vLight;

void main() {
  // Ladera negra: tapa lo que hay detrás y recoge algo de luz bajo la cresta.
  gl_FragColor = vec4(paletteRamp(vTone) * vLight * pow(max(vUp, 0.0), 5.0) * 0.2, 1.0);
}
