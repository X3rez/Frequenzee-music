#include <fz_signal>
#include <fz_common>
#include <fz_noise>
#include <fz_palette>
uniform float uReveal;
varying vec2 vP;

// Masas que orbitan: los graves las hinchan.
float mass(vec2 p) {
  float m = 0.0;
  float t = uBassPhase * 0.32 + uTime * 0.08;
  float grow = (0.37 + uBass * 0.17 * uIntensity + uBeat * 0.05) * uReveal;
  for (int i = 0; i < 5; i++) {
    float k = float(i);
    float a = t * (0.6 + k * 0.17) + k * 2.1;
    vec2 c = vec2(cos(a) * (0.32 + 0.13 * k), sin(a * 1.21 + k) * (0.2 + 0.075 * k));
    float r = grow * (1.15 - k * 0.1) * (0.85 + spectrumAt(0.08 + k * 0.19) * 0.4);
    vec2 d = p - c;
    m += r * r / (dot(d, d) + 0.018);
  }
  return m;
}

// Distorsión de dominio: el ruido desplaza la rejilla sobre la que se vuelve a medir.
vec2 warp(vec2 p) {
  float t = uMidPhase * 0.2;
  vec2 q = p * 1.35;
  vec2 n = vec2(snoise(vec3(q, t)), snoise(vec3(q + 7.3, t * 0.9 + 3.0)));
  q += n * (0.45 + uMid * 0.4 * uIntensity);
  for (int i = 1; i <= 3; i++) {
    float k = float(i);
    q += (0.42 / k) * sin(q.yx * 1.75 * k + vec2(t * 1.7, -t * 1.3) + k * 1.9);
  }
  return q;
}

float height(vec2 p, out vec2 q, out float body) {
  q = warp(p);
  body = mass(p + (q - p * 1.35) * 0.16);
  float folds = 0.5 + 0.5 * sin(q.x * 2.4 + q.y * 1.9 + uTime * 0.25);
  return folds * 0.55 + smoothstep(0.4, 3.2, body) * 0.75;
}

void main() {
  vec2 q, unused;
  float body, ignored;
  float h = height(vP, q, body);
  const float e = 0.006;
  float hx = height(vP + vec2(e, 0.0), unused, ignored);
  float hy = height(vP + vec2(0.0, e), unused, ignored);
  vec3 n = normalize(vec3(h - hx, h - hy, e * 1.7));

  // Fuera de las masas queda negro: la energía flota en el vacío.
  float inside = smoothstep(1.25, 1.6, body);
  // Menisco: el borde del fluido concentra la luz.
  float rim = exp(-abs(body - 1.42) * 5.5);

  float plasma = cycle(uEvolution);
  float tone = clamp(h * 0.85 - 0.12 + 0.18 * sin(q.x * 1.3 - uTime * 0.3), 0.0, 1.0);
  vec3 ink = paletteRamp(tone);

  vec3 key = normalize(vec3(-0.5, 0.65, 0.55));
  float diffuse = max(dot(n, key), 0.0);
  float lit = diffuse * diffuse;
  float spec = gloss(dot(n, normalize(key + vec3(0.0, 0.0, 1.0))), 90.0);
  // Sin `pow`: donde la superficie es plana la base vale 0 y algunas GPU dan NaN.
  float slope = max(1.0 - n.z, 0.0);
  float graze = slope * mix(1.0, slope, 0.5) * step(1e-5, slope);

  // Fluido denso: superficie oscura, brillo de aceite.
  vec3 sheen = paletteCycle(h * 0.9 + graze * 0.8 + uTime * 0.03);
  vec3 fluid = ink * (0.012 + lit * lit * diffuse * 0.95) + sheen * graze * 0.42 + uAccent * spec * (0.7 + uEnergy * 0.7);

  // Plasma: filamentos en los pliegues; los agudos los encienden.
  float f = q.x * 1.9 + q.y * 2.3 + h * 2.0;
  float thread = 0.016 / (abs(sin(f * 1.6 + uTreblePhase * 0.15)) + 0.022);
  float fine = 0.008 / (abs(sin(f * 4.3 - uTreblePhase * 0.3)) + 0.02);
  vec3 arcs = mix(ink, uAccent, 0.25) * thread * (0.35 + uEnergy * 0.7 + plasma * 0.5);
  arcs += uHigh * fine * uTreble * (0.7 + plasma * 0.9) * uIntensity;

  vec3 color = mix(fluid, fluid * 0.4, plasma) + arcs * mix(0.55, 1.3, plasma);
  color *= inside;
  color += mix(uMidColor, uHigh, tone) * rim * (0.35 + uEnergy * 0.75 + uFlash * 0.2);
  color += uLow * smoothstep(0.5, 1.4, body) * (1.0 - inside) * 0.07;
  gl_FragColor = vec4(color * smoothstep(0.0, 0.3, uReveal), 1.0);
}
