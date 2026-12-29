#include <fz_signal>
#include <fz_common>
#include <fz_noise>
#include <field>

varying vec3 vNormalW;
varying vec3 vView;
varying vec3 vDir;
varying float vHeight;

vec3 surface(vec3 n) { return n * (1.0 + field(n)); }

void main() {
  vec3 n = normalize(position);
  float h = field(n);
  vec3 p = n * (1.0 + h);

  // Normal real de la superficie deformada, por diferencias finitas.
  vec3 tangent = normalize(abs(n.y) < 0.95 ? cross(n, vec3(0.0, 1.0, 0.0)) : cross(n, vec3(1.0, 0.0, 0.0)));
  vec3 bitangent = cross(n, tangent);
  const float e = 0.022;
  vec3 a = surface(normalize(n + tangent * e)) - p;
  vec3 b = surface(normalize(n + bitangent * e)) - p;
  vec3 normal_ = normalize(cross(a, b));
  if (dot(normal_, n) < 0.0) normal_ = -normal_;

  float scale = mix(0.02, 1.0, uReveal);
  vec4 world = modelMatrix * vec4(p * scale, 1.0);
  vNormalW = normalize(mat3(modelMatrix) * normal_);
  vView = cameraPosition - world.xyz;
  vDir = n;
  vHeight = h;
  gl_Position = projectionMatrix * viewMatrix * world;
}
