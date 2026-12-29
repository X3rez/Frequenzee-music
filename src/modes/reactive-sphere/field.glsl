// Campo de deformación de la esfera. `n` es la dirección desde el centro.
uniform float uReveal;

vec3 twist(vec3 n) {
  // Medios: retuercen la superficie alrededor de un eje que cambia despacio.
  float a = n.y * uMid * 1.15 * sin(uMidPhase * 0.7) * uIntensity;
  return rotateY(n, a);
}

float field(vec3 n) {
  vec3 p = twist(n);
  float crystal = cycle(uEvolution);

  // Graves: masas grandes y lentas.
  float swell = snoise(p * 1.15 + vec3(0.0, uBassPhase * 0.45, uTime * 0.1));
  // Medios: ondulación; al evolucionar se afila en crestas.
  float ripple = snoise(p * mix(2.3, 3.4, crystal) + vec3(uMidPhase * 0.4, 0.0, -uTime * 0.12));
  float ridge = 1.0 - abs(ripple) * 2.0;
  ripple = mix(ripple, ridge, crystal * 0.85);
  // Espectro: cada latitud responde a su frecuencia, graves en el ecuador.
  // Redondeada en el ecuador y promediada: un tono puro no debe abrir un filo
  // más fino que la malla.
  float y = p.y + swell * 0.16 + ripple * 0.05;
  float latitude = sqrt(y * y + 0.02) - 0.1;
  float bars = (spectrumAt(latitude - 0.09) + spectrumAt(latitude + 0.09)
    + 2.0 * spectrumAt(latitude - 0.045) + 2.0 * spectrumAt(latitude + 0.045) + 2.0 * spectrumAt(latitude)) / 8.0;

  float h = swell * (0.06 + uBass * 0.3)
          + ripple * (0.02 + uMid * 0.13)
          + bars * 0.26
          + uBeat * 0.075;
  return h * uIntensity * smoothstep(0.0, 0.8, uReveal);
}
