#define FZ_PI 3.14159265359
#define FZ_TAU 6.28318530718

mat2 rot2(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
vec3 rotateY(vec3 p, float a) { p.xz = rot2(a) * p.xz; return p; }
float hash11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
// Tramo de un ciclo: 0 → 1 → 0 suave, para la evolución lenta.
float cycle(float t) { return 0.5 - 0.5 * cos(t * FZ_TAU); }
// Recorre `count` formas con la evolución: se detiene en cada una y pasa a la
// siguiente. x: forma actual, y: forma siguiente, z: mezcla. `seed` escalona.
vec3 formStage(float t, float count, float seed) {
  float s = t * count;
  float i = mod(floor(s), count);
  return vec3(i, mod(i + 1.0, count), smoothstep(0.55 + seed * 0.2, 0.8 + seed * 0.2, fract(s)));
}
// Brillo especular. Equivale a pow(d, power) cerca de 1, pero siempre es finito:
// con exponentes altos, `pow` da NaN en algunas GPU y el bloom lo extiende a todo.
float gloss(float d, float power) { return exp2((min(d, 1.0) - 1.0) * power * 1.4427); }
