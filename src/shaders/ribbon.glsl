// Solo para vertex shaders. Desplaza `here` en perpendicular al trazo, con
// grosor constante en pantalla: `width` va en fracciones de la altura.
vec4 ribbon(vec4 here, vec4 next, float side, float width) {
  vec2 aspect = vec2(projectionMatrix[1][1] / projectionMatrix[0][0], 1.0);
  vec2 dir = normalize((next.xy / next.w - here.xy / here.w) * aspect + 1e-7);
  here.xy += vec2(-dir.y, dir.x) / aspect * width * side * here.w;
  return here;
}
