// Trayectoria del túnel. `d` es la distancia por delante de la cámara.
#define DEPTH 90.0
uniform float uReveal;

float travel() { return uTime * 17.0 + uBassPhase * 7.0; }

vec2 bend(float d) {
  // La curva se cierra según evoluciona la canción.
  float curl = mix(0.25, 1.0, cycle(uEvolution + 0.1));
  float a = uTime * 0.16;
  return vec2(sin(a) + 0.4 * sin(a * 2.3 + 1.0), 0.6 * cos(a * 0.8)) * d * d * 0.0022 * curl;
}

float tunnelRadius(float d) {
  // Los graves ensanchan el paso; la onda se propaga desde la cámara.
  return 3.1 * (1.0 + uBass * 0.32 * exp(-d * 0.03) * uIntensity + uBeat * 0.07) * mix(4.0, 1.0, uReveal);
}

float roll(float d) { return uMidPhase * 0.22 + uRotation * 0.4 + d * 0.012 * sin(uEvolution * FZ_TAU); }

vec4 project(vec2 p, float d) {
  return projectionMatrix * viewMatrix * vec4(p + bend(d), cameraPosition.z - d, 1.0);
}

float haze(float d) { return exp(-d * 0.032) * (1.0 - smoothstep(DEPTH * 0.8, DEPTH, d)); }
