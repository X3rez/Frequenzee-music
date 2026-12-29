#include <fz_signal>
#include <fz_common>
#include <fz_noise>
#include <field>
varying float vUp;
varying float vTone;
varying float vLight;

void main() {
  float x = position.x * 2.0 - 1.0;
  // Más vértices en el centro, donde las crestas se ven de cerca.
  x *= mix(0.55, 1.0, abs(x));
  float level;
  vec3 p = terrain(x, level);
  vTone = clamp(p.y * 0.3 + level * 0.35, 0.0, 1.0);
  vLight = level * fade(x);
  vUp = position.y * 0.5 + 0.5;
  if (position.y < 0.0) p.y = -4.0;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
