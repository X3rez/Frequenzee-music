import { BufferAttribute, type BufferGeometry, Vector3 } from 'three';

const key = (v: Vector3): string => `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`;

/**
 * Prepara un poliedro para dibujar solo sus aristas reales. `aEdge` guarda
 * coordenadas baricéntricas; donde dos triángulos forman una misma cara, la
 * diagonal que comparten se anula sumando 1.
 */
export const withEdges = (source: BufferGeometry): BufferGeometry => {
  const geometry = source.index ? source.toNonIndexed() : source.clone();
  source.dispose();
  geometry.deleteAttribute('uv');
  geometry.computeVertexNormals();

  const position = geometry.getAttribute('position');
  const edge = new Float32Array(position.count * 3);
  const faces: { corners: [Vector3, Vector3, Vector3]; normal: Vector3 }[] = [];
  for (let i = 0; i < position.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => new Vector3().fromBufferAttribute(position, i + k)) as [Vector3, Vector3, Vector3];
    faces.push({ corners: [a, b, c], normal: new Vector3().subVectors(b, a).cross(new Vector3().subVectors(c, a)).normalize() });
  }
  faces.forEach((face, f) => {
    for (let k = 0; k < 3; k++) {
      const ends = [key(face.corners[(k + 1) % 3]!), key(face.corners[(k + 2) % 3]!)];
      const flat = faces.some((other, o) =>
        o !== f && other.normal.dot(face.normal) > 0.999 && ends.every((end) => other.corners.some((v) => key(v) === end)));
      // La coordenada k vale 0 en la arista opuesta al vértice k.
      for (let v = 0; v < 3; v++) edge[(f * 3 + v) * 3 + k] = (v === k ? 1 : 0) + (flat ? 1 : 0);
    }
  });
  geometry.setAttribute('aEdge', new BufferAttribute(edge, 3));
  return geometry;
};
