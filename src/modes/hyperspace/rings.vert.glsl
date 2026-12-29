#include <fz_signal>
#include <fz_common>
#include <field>
attribute float aSeed;
uniform float uSpacing;
varying float vLight;
varying float vTone;
varying float vSide;

float polygon(float a, float sides) {
  float slice = FZ_TAU / sides;
  return cos(slice * 0.5) / cos(mod(a, slice) - slice * 0.5);
}

void main() {
  float offset = aSeed * uSpacing - travel();
  float d = mod(offset, DEPTH);
  // Cada anillo conserva su frecuencia mientras cruza el túnel.
  float id = aSeed + floor(offset / DEPTH) * 31.0;
  vTone = hash11(mod(id, 997.0));
  float level = spectrumAt(vTone);

  // Los polígonos ganan lados al evolucionar.
  float sides = 3.0 + 5.0 * cycle(uEvolution * 0.7);
  float a = position.x * FZ_TAU;
  float shape = mix(polygon(a, floor(sides)), polygon(a, floor(sides) + 1.0), smoothstep(0.25, 0.75, fract(sides)));
  float wave = waveAt(position.x) * max(sin(position.x * FZ_PI), 0.0) * 0.22 * uIntensity;

  float thick = 0.016 + level * 0.06 + d * 0.0011;
  float r = tunnelRadius(d) * 1.12 * (shape + wave) * (1.0 + position.y * thick * 0.5);
  float spin = a + roll(d) + (vTone - 0.5) * uMid * 1.2;
  gl_Position = project(vec2(cos(spin), sin(spin)) * r, max(d, 0.3));
  vSide = position.y;
  vLight = (0.13 + level * level * 2.6 + uTreble * 0.25) * haze(d) * smoothstep(1.5, 9.0, d) * uReveal;
}
