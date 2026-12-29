#include <fz_signal>
uniform float uReveal;
varying float vSample;
varying float vSide;

void main() {
  float edge = (1.0 - smoothstep(0.25, 1.0, abs(vSide)));
  float light = 0.3 + abs(vSample) * 1.6 + uEnergy * 0.3;
  gl_FragColor = vec4(mix(uHigh, uAccent, abs(vSample)) * light * edge * uReveal, 1.0);
}
