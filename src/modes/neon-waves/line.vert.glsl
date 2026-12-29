#include <fz_signal>
#include <fz_common>
#include <fz_noise>
#include <fz_ribbon>
#include <field>
varying float vSide;
varying float vTone;
varying float vLight;

void main() {
  float x = position.x * 2.0 - 1.0;
  // Más vértices en el centro, donde las crestas se ven de cerca.
  x *= mix(0.55, 1.0, abs(x));
  float level;
  float ignored;
  vec3 p = terrain(x, level);
  vec3 q = terrain(x + 0.004, ignored);
  mat4 vp = projectionMatrix * viewMatrix;
  vec4 here = ribbon(vp * vec4(p, 1.0), vp * vec4(q, 1.0), position.y, 0.0016 + 0.011 / (12.0 - p.z) + level * 0.0012);
  // Un poco hacia la cámara, para no chocar con su propia ladera.
  here.z -= 0.0006 * here.w;
  gl_Position = here;
  vSide = position.y;
  vTone = clamp(p.y * 0.3 + level * 0.35, 0.0, 1.0);
  vLight = (0.17 + level * (0.75 + uTreble * 0.6)) * fade(x);
}
