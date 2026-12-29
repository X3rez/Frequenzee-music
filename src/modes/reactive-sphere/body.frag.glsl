#include <fz_signal>
#include <fz_common>
#include <fz_palette>
uniform float uReveal;

varying vec3 vNormalW;
varying vec3 vView;
varying vec3 vDir;
varying float vHeight;

void main() {
  vec3 n = normalize(vNormalW);
  vec3 v = normalize(vView);
  float facing = max(dot(n, v), 0.0);
  float fresnel = pow(1.0 - facing, 3.0);

  // Cuerpo: vidrio negro con una luz principal y un contraluz.
  vec3 key = normalize(vec3(-0.55, 0.8, 0.6));
  vec3 rimLight = normalize(vec3(0.75, -0.35, -0.55));
  float diffuse = max(dot(n, key), 0.0);
  float spec = gloss(dot(n, normalize(key + v)), 70.0);
  float back = pow(max(dot(n, rimLight), 0.0), 1.6);

  // Anillos de interferencia: curvas de nivel del relieve, como en una lente.
  float tone = clamp(vHeight * 2.3 + 0.12, 0.0, 1.0);
  float f = vHeight * mix(26.0, 40.0, uEnergyLong) + vDir.y * 2.2 - uTime * 0.12;
  float width = fwidth(f);
  float line = 1.0 - smoothstep(0.0, 1.35, abs(fract(f - 0.5) - 0.5) / max(width, 1e-4));
  // Donde las líneas se juntan demasiado, se funden en lugar de vibrar.
  line *= 1.0 - smoothstep(0.35, 0.9, width);

  vec3 ink = paletteRamp(tone);
  vec3 color = uDeep * 0.6;
  color += ink * diffuse * diffuse * 0.16;
  color += mix(ink, uAccent, 0.35) * spec * 0.55;
  color += uHigh * back * (0.1 + uMid * 0.28);
  color += ink * line * (0.22 + min(uTreble, 1.0) * 1.35 + tone * min(uBass, 1.0) * 0.9) * (0.35 + 0.65 * facing);
  color += mix(uLow, mix(uMidColor, uHigh, tone), 0.35 + tone * 0.65) * fresnel * (0.55 + uEnergy * 0.9 + uFlash * 0.7);
  // Agudos: solo encienden las crestas más altas.
  color += uAccent * smoothstep(0.6, 1.0, tone) * min(uTreble, 1.0) * 0.32;

  gl_FragColor = vec4(color * smoothstep(0.0, 0.35, uReveal), 1.0);
}
