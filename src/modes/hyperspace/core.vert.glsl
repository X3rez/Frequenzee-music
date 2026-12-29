#include <fz_signal>
#include <fz_common>
#include <field>
varying vec2 vUv;

void main() {
  // Resplandor al fondo del túnel: marca hacia dónde se viaja.
  float d = DEPTH * 0.86;
  vUv = position.xy;
  gl_Position = project(position.xy * mix(9.0, 26.0, uEnergy), d);
}
