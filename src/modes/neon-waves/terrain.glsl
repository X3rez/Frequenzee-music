// Cada fila es el espectro de un instante. Nace ante la cámara y avanza al horizonte.
#define ROWS 128.0
#define SPACING 0.52
uniform float uReveal;
uniform float uScroll;
uniform sampler2D uHistory;
attribute float aSeed;

float past(float f, float v) {
  // Interpolación suave entre bandas: sin picos de un solo vértice.
  float x = clamp(f, 0.0, 1.0) * 63.0;
  float i = floor(x);
  float t = x - i;
  t = t * t * (3.0 - 2.0 * t);
  return texture2D(uHistory, vec2((i + t + 0.5) / 64.0, v)).r;
}

// x: posición lateral −1..1. Devuelve la posición en el mundo.
vec3 terrain(float x, out float level) {
  float age = aSeed + fract(uScroll);
  float row = floor(uScroll) - aSeed;
  float v = (mod(row, ROWS) + 0.5) / ROWS;
  float side = abs(x);

  // El relieve evoluciona de un valle entre montañas a una cordillera central.
  float form = smoothstep(0.2, 0.8, cycle(uEvolution));
  float f = mix(1.0 - side, side, form);
  level = (past(f - 0.045, v) + past(f - 0.02, v) + past(f + 0.02, v) + past(f + 0.045, v)) * 0.25;
  float reach = mix(0.25 + 1.1 * side, 1.15 - 0.85 * side, form);

  float dist = age * SPACING;
  float hills = snoise(vec3(x * 2.2, row * 0.045, uEvolution * 2.0));
  float swell = snoise(vec3(x * 5.0, row * 0.11, 7.0));
  float h = pow(max(level, 0.0), 1.35) * reach * 3.6;
  h += (hills * 0.5 + 0.4) * reach * 0.75 + swell * 0.12 * (0.4 + uMid);
  // La música actual también levanta lo ya escrito: el paisaje entero late.
  h *= 0.82 + uBass * 0.42 * exp(-dist * 0.045) + uBeat * 0.1;
  h *= uIntensity * smoothstep(0.0, 5.0, age) * smoothstep(0.0, 1.0, uReveal * 1.6 - dist * 0.012);
  h *= (1.0 - smoothstep(0.8, 1.0, side));
  return vec3(x * (13.0 + dist * 0.62), h, 5.0 - dist);
}

float fade(float x) {
  float dist = (aSeed + fract(uScroll)) * SPACING;
  return exp(-dist * 0.034) * smoothstep(0.0, 1.6, dist) * (1.0 - smoothstep(0.55, 1.0, abs(x))) * smoothstep(0.0, 0.5, uReveal);
}
