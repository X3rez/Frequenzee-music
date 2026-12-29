#include <fz_signal>
#include <fz_common>
#include <fz_noise>
uniform float uReveal;
uniform float uGain;
attribute vec4 aExtra;
varying float vLight;
varying float vSoft;
varying vec3 vColor;

vec3 onSphere(float u, float v) {
  float y = u * 2.0 - 1.0;
  float a = v * FZ_TAU;
  return vec3(cos(a) * sqrt(1.0 - y * y), y, sin(a) * sqrt(1.0 - y * y));
}

// Flujo de Arnold-Beltrami-Childress: es su propio rotacional, así que las
// partículas forman corrientes sin amontonarse, y no cuesta ni un ruido.
vec3 flow(vec3 p) {
  return vec3(sin(p.z) + cos(p.y), sin(p.x) + cos(p.z), sin(p.y) + cos(p.x));
}

vec3 cloud(vec4 s) { return onSphere(s.x, s.y) * 3.6 * pow(s.z, 0.62); }

vec3 disc(vec4 s) {
  float r = 0.15 + 4.7 * pow(s.z, 0.9);
  float arm = floor(s.x * 3.0) / 3.0 * FZ_TAU;
  // Brazos densos con un velo tenue entre ellos.
  float side = s.y * 2.0 - 1.0;
  float spread = side * pow(abs(side), 2.2) * 0.62;
  float a = arm + r * 0.95 + spread * 1.7 - uBassPhase * 0.35 / (0.6 + r * 0.4);
  return vec3(cos(a) * r, (s.w - 0.5) * (1.1 - r * 0.13), sin(a) * r);
}

vec3 shell(vec4 s) {
  vec3 n = onSphere(s.x, s.y);
  float inner = step(0.82, s.w);
  float bump = spectrumAt(abs(n.y) * 0.8 + 0.05);
  return n * mix(3.1 + bump * 0.75 * uIntensity + s.z * 0.12, 1.0 + s.z * 0.5 + uBass * 0.5, inner);
}

vec3 filaments(vec4 s) {
  // Nudo toroidal (2,3): una sola hebra que se cruza consigo misma.
  float t = s.x * FZ_TAU;
  float r = 2.6 + 1.15 * cos(3.0 * t);
  vec3 p = vec3(r * cos(2.0 * t), 1.5 * sin(3.0 * t), r * sin(2.0 * t));
  return p + onSphere(s.y, s.w) * (0.06 + 0.55 * pow(s.z, 3.0)) * (1.0 + spectrumAt(s.x) * 1.1 * uIntensity);
}

vec3 form(float i, vec4 s) {
  if (i < 0.5) return cloud(s);
  if (i < 1.5) return disc(s);
  if (i < 2.5) return shell(s);
  return filaments(s);
}

void main() {
  vec4 s = vec4(position, aExtra.x);
  // Tres poblaciones: graves en el centro, medios en las corrientes, agudos fuera.
  float kind = aExtra.y;
  float isBass = 1.0 - smoothstep(0.34, 0.36, kind);
  float isTreble = smoothstep(0.76, 0.78, kind);
  float isMid = 1.0 - isBass - isTreble;
  float tone = isBass * kind * 0.7 + isMid * (0.3 + kind * 0.4) + isTreble * (0.72 + (kind - 0.77) * 1.2);
  vec3 stage = formStage(uEvolution + 0.25, 4.0, aExtra.z);
  vec3 p = form(stage.x, s);
  if (stage.z > 0.0) p = mix(p, form(stage.y, s), stage.z);
  // A mitad del cambio se abren, en lugar de cruzarse por el centro.
  p *= 1.0 + 0.35 * sin(stage.z * FZ_PI);

  float t = uMidPhase * 0.5;
  float push = (0.1 + isMid * uMid * 0.55 + uMid * 0.1 + sin(stage.z * FZ_PI) * 0.5) * uIntensity;
  p += flow(p * 0.75 + t) * push * 0.34;
  p += flow(p * 1.9 - t * 1.4) * push * 0.2;

  float r = length(p);
  // El radio ordena color y frecuencia: graves en el núcleo, agudos en el borde.
  float ramp = clamp(mix(tone, r / 5.4, 0.72), 0.0, 1.0);
  float level = spectrumAt(ramp * 0.92 + 0.03);
  // Graves: respiración. Golpe: onda que recorre la nube de dentro afuera.
  float wave = exp(-pow(r - (1.0 - uBeat) * 5.5, 2.0) * 1.6) * uBeat;
  p *= 1.0 + (uBass * (0.1 + isBass * 0.24) + wave * 0.2) * uIntensity;
  p *= 1.0 + isTreble * (0.14 + level * 0.3);

  p = rotateY(p, uRotation * 0.7);
  p.yz = rot2(sin(uRotation * 0.3) * 0.22) * p.yz;
  p *= mix(3.5 + aExtra.z * 4.0, 1.0, smoothstep(0.0, 0.95, uReveal));

  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;

  float twinkle = pow(0.5 + 0.5 * sin(uTreblePhase * 4.0 + aExtra.w * FZ_TAU), 8.0);
  float spark = isTreble * twinkle * uTreble;
  vLight = (0.38 + level * 1.5 + wave * 0.9 + spark * 2.4) * mix(1.6, 0.9, smoothstep(0.0, 2.5, r)) * uGain * smoothstep(0.0, 0.5, uReveal);
  vLight *= smoothstep(0.6, 3.0, -mv.z);
  vec3 ink = ramp < 0.5 ? mix(uLow, uMidColor, ramp * 2.0) : mix(uMidColor, uHigh, ramp * 2.0 - 1.0);
  vColor = mix(ink, uAccent, clamp(spark + wave * 0.35, 0.0, 0.8));

  float size = mix(2.2, 5.6, pow(aExtra.w, 7.0)) * (1.0 + level * 0.5 + spark * 0.9);
  float limit = 15.0;
  vSoft = 0.0;
  // Las primeras son gas: grandes, tenues, dan cuerpo a la nube. Su número es fijo
  // porque cada una cubre miles de píxeles.
  if (gl_VertexID < 170) {
    size = mix(80.0, 170.0, aExtra.w) * (0.85 + uBass * 0.3);
    limit = 200.0;
    vLight = (0.035 + level * 0.07 + uBass * 0.02) * smoothstep(0.2, 1.0, uReveal);
    vSoft = 1.0;
    vColor = mix(ink, uLow, 0.25);
  }
  gl_PointSize = clamp(size * uPixelRatio * 9.0 / -mv.z, 1.5, limit * uPixelRatio);
}
