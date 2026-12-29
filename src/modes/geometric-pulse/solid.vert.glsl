#include <fz_signal>
#include <fz_common>
#include <fz_noise>
uniform float uReveal;
uniform float uCount;
attribute vec3 aEdge;
attribute vec4 aSeed;
varying vec3 vEdge;
varying vec3 vNormalW;
varying vec3 vView;
varying float vLevel;
varying float vTone;
varying float vShow;

vec3 lattice(float id) {
  float n = ceil(pow(uCount, 1.0 / 3.0));
  vec3 cell = vec3(mod(id, n), mod(floor(id / n), n), floor(id / (n * n)));
  return (cell - (n - 1.0) * 0.5) * (6.2 / n);
}

vec3 globe(float id) {
  float y = 1.0 - 2.0 * (id + 0.5) / uCount;
  float a = id * 2.39996323;
  return vec3(cos(a) * sqrt(1.0 - y * y), y, sin(a) * sqrt(1.0 - y * y)) * 3.5;
}

vec3 helix(float id) {
  float strand = mod(id, 3.0);
  float t = floor(id / 3.0) / (uCount / 3.0);
  float a = t * FZ_TAU * 2.5 + strand * FZ_TAU / 3.0 + uMidPhase * 0.12;
  return vec3(cos(a) * (2.3 + 1.2 * sin(t * FZ_PI)), (t - 0.5) * 5.3, sin(a) * (2.3 + 1.2 * sin(t * FZ_PI)));
}

vec3 wall(float id) {
  // Columnas ordenadas por frecuencia: el muro es un ecualizador.
  float rows = ceil(sqrt(uCount / 1.9));
  float columns = ceil(uCount / rows);
  float c = floor(id / rows);
  float r = mod(id, rows);
  return vec3((c / max(columns - 1.0, 1.0) - 0.5) * 9.6, (r / max(rows - 1.0, 1.0) - 0.5) * 5.4, 0.0);
}

vec3 place(float form, float id) {
  if (form < 0.5) return lattice(id);
  if (form < 1.5) return globe(id);
  if (form < 2.5) return helix(id);
  return wall(id);
}

void main() {
  float id = aSeed.x;
  float band = id / uCount;
  float level = spectrumAt(band * 0.94 + 0.03);

  vec3 stage = formStage(uEvolution, 4.0, aSeed.y);
  vec3 home = place(stage.x, id);
  if (stage.z > 0.0) home = mix(home, place(stage.y, id), stage.z);
  float moving = sin(stage.z * FZ_PI);

  // Posición: graves separan, los medios ondulan, cada banda empuja su pieza.
  vec3 outward = normalize(home + vec3(0.001, 0.002, 0.003));
  vec3 center = home * (1.0 + uBass * 0.13 * uIntensity);
  center += outward * (level * 0.55 + uBeat * 0.22 + moving * 0.9) * uIntensity;
  center += vec3(0.0, 0.0, 1.0) * (step(2.5, stage.x) * (1.0 - stage.z) + step(2.5, stage.y) * stage.z) * level * 1.7 * uIntensity;
  float drift = snoise(home * 0.35 + vec3(0.0, uTime * 0.25, 0.0));
  center += outward * drift * (0.1 + uMid * 0.35) * uIntensity;

  float cell = 6.2 / ceil(pow(uCount, 1.0 / 3.0));
  float grow = smoothstep(aSeed.z * 0.5, 0.5 + aSeed.z * 0.5, uReveal);
  float scale = cell * (0.13 + level * 0.3 * uIntensity + uBass * 0.05 + aSeed.w * 0.05) * grow;

  // Rotación propia, guiada por los medios y por el cambio de formación.
  float spin = uMidPhase * (0.35 + aSeed.y * 0.5) + aSeed.w * FZ_TAU + moving * 2.5 + uRotation;
  vec3 p = position;
  vec3 n = normal;
  p.xy = rot2(spin * 0.7) * p.xy; n.xy = rot2(spin * 0.7) * n.xy;
  p = rotateY(p, spin); n = rotateY(n, spin);

  vec3 world = center * mix(2.2, 1.0, smoothstep(0.0, 1.0, uReveal)) + p * scale;
  float turn = uRotation * 0.8;
  world = rotateY(world, turn); n = rotateY(n, turn);
  float tilt = sin(uRotation * 0.35) * 0.3;
  world.yz = rot2(tilt) * world.yz; n.yz = rot2(tilt) * n.yz;

  vEdge = aEdge;
  vNormalW = n;
  vView = cameraPosition - world;
  vLevel = level;
  vTone = band;
  vShow = smoothstep(0.0, 0.3, uReveal);
  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
}
