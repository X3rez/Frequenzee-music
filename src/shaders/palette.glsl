// Recorre la paleta: 0 graves, 0.5 medios, 1 agudos.
vec3 paletteRamp(float t) {
  t = clamp(t, 0.0, 1.0);
  return t < 0.5
    ? mix(uLow, uMidColor, smoothstep(0.0, 0.5, t))
    : mix(uMidColor, uHigh, smoothstep(0.5, 1.0, t));
}

// Un tono por fase, volviendo al inicio sin saltos.
vec3 paletteCycle(float t) { return paletteRamp(abs(fract(t) * 2.0 - 1.0)); }
