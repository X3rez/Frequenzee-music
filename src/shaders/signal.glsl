// Señal de audio, ajustes y paleta, compartidos por todos los modos.
uniform float uTime;
uniform float uBass;
uniform float uMid;
uniform float uTreble;
uniform float uEnergy;
uniform float uEnergyLong;
uniform float uBeat;
uniform float uFlash;
uniform float uBassPhase;
uniform float uMidPhase;
uniform float uTreblePhase;
uniform float uRotation;
uniform float uEvolution;
uniform float uIntensity;
uniform float uPixelRatio;
uniform vec3 uDeep;
uniform vec3 uLow;
uniform vec3 uMidColor;
uniform vec3 uHigh;
uniform vec3 uAccent;
uniform sampler2D uSpectrum;
uniform sampler2D uWave;

float spectrumAt(float x) { return texture2D(uSpectrum, vec2(clamp(x, 0.008, 0.992), 0.5)).r; }
float waveAt(float x) { return texture2D(uWave, vec2(x, 0.5)).r; }
