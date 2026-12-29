#include <fz_signal>
varying vec2 vP;

void main() {
  // Pantalla completa, pero respetando óptica, zoom y encuadre de la cámara.
  float aspect = projectionMatrix[1][1] / projectionMatrix[0][0];
  vec2 p = position.xy + projectionMatrix[2].xy;
  p.x *= aspect;
  p *= max(1.0, 1.05 / aspect) * 2.414 / projectionMatrix[1][1];
  vP = p + cameraPosition.xy * 0.07;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
