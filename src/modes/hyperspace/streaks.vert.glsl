#include <fz_signal>
#include <fz_common>
#include <fz_ribbon>
#include <field>
attribute vec4 aSeed;
varying float vLight;
varying float vTone;
varying vec2 vUv;

void main() {
  float d = mod(aSeed.x * DEPTH - travel(), DEPTH);
  float stretch = 0.25 + uEnergy * 2.6 * uIntensity + uBeat * 1.4;
  float level = spectrumAt(aSeed.z);

  // Casi todas las motas viajan por la pared; algunas, por dentro.
  float r = tunnelRadius(d) * mix(0.45, 1.5, pow(aSeed.w, 0.45));
  float a = aSeed.y * FZ_TAU + roll(d);
  vec2 p = vec2(cos(a), sin(a)) * r;

  float near = max(d, 0.5);
  float far = near + stretch;
  vec4 head = project(p, near);
  vec4 tail = project(p, far);
  vec4 here = position.x < 0.5 ? head : tail;
  float width = (0.0014 + 0.02 / (near + 3.0) * (0.5 + level * 0.7));
  gl_Position = ribbon(here, position.x < 0.5 ? tail : head, position.x < 0.5 ? position.y : -position.y, width);

  vUv = position.xy;
  vTone = aSeed.z;
  vLight = (0.34 + level * 1.5 + uTreble * 0.8 * aSeed.w) * haze(d) * smoothstep(0.5, 4.0, d) * uReveal;
}
