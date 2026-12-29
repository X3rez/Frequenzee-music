#include <fz_signal>
#include <fz_common>
#include <fz_palette>
varying vec3 vEdge;
varying vec3 vNormalW;
varying vec3 vView;
varying float vLevel;
varying float vTone;
varying float vShow;

void main() {
  vec3 n = normalize(vNormalW);
  vec3 v = normalize(vView);
  // Relativo a la cámara: en móvil o con el zoom alejado la figura no se apaga.
  float depth = exp(-max(length(vView) - length(cameraPosition) + 3.5, 0.0) * 0.16);

  // Aristas de grosor constante en pantalla.
  vec3 w = fwidth(vEdge);
  vec3 e = smoothstep(w * 0.5, w * 1.9, vEdge);
  float edge = 1.0 - min(min(e.x, e.y), e.z);

  float key = max(dot(n, normalize(vec3(-0.5, 0.85, 0.5))), 0.0);
  float spec = gloss(dot(n, normalize(normalize(vec3(-0.5, 0.85, 0.5)) + v)), 40.0);
  float fresnel = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  vec3 ink = paletteRamp(vTone);
  float level = vLevel * vLevel;

  vec3 color = uDeep * 0.5;
  color += ink * (key * 0.09 + level * 0.6 * (0.4 + key));
  color += mix(ink, uAccent, 0.4) * spec * 0.5;
  color += ink * fresnel * (0.2 + uEnergy * 0.35);
  color += mix(ink, uAccent, clamp(level * 0.8, 0.0, 0.7)) * edge * (0.2 + level * 2.3 + uTreble * 0.45 + uFlash * 0.15);
  gl_FragColor = vec4(color * depth * vShow, 1.0);
}
