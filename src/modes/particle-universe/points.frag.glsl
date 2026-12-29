varying float vLight;
varying float vSoft;
varying vec3 vColor;

void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  // Las motas tienen núcleo; el gas se desvanece sin borde.
  float f = max(1.0 - d * d, 0.0);
  float a = mix(max(1.0 - d, 0.0) * f, f * f * f, vSoft);
  gl_FragColor = vec4(vColor * vLight * a, 1.0);
}
