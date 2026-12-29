import { BoxGeometry, IcosahedronGeometry } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_MODE, getMode, MODES } from '@/modes/registry';
import { withEdges } from '@/modes/geometric-pulse/solids';
import { createDefaults } from '@/settings/schema';

vi.mock('@/visualization/signalUniforms', () => ({ signalUniforms: {} }));

describe('registro de modos', () => {
  it('contiene los seis modos, con identificadores únicos', () => {
    expect(MODES).toHaveLength(6);
    expect(new Set(MODES.map((m) => m.id)).size).toBe(6);
  });

  it('un modo desconocido cae en el predeterminado', () => {
    expect(getMode('ya-no-existe').id).toBe(DEFAULT_MODE);
    expect(createDefaults().mode).toBe(DEFAULT_MODE);
  });
});

describe('aristas de los poliedros', () => {
  /** Aristas visibles: coordenada que llega a 0 en dos de los tres vértices. */
  const visible = (edge: ArrayLike<number>): number => {
    let count = 0;
    for (let f = 0; f < edge.length; f += 9) {
      for (let k = 0; k < 3; k++) if (Math.min(edge[f + k]!, edge[f + 3 + k]!, edge[f + 6 + k]!) === 0) count++;
    }
    return count;
  };

  it('el cubo no dibuja las diagonales de sus caras', () => {
    expect(visible(withEdges(new BoxGeometry()).getAttribute('aEdge').array)).toBe(24);
  });

  it('el icosaedro conserva todas', () => {
    expect(visible(withEdges(new IcosahedronGeometry(1, 0)).getAttribute('aEdge').array)).toBe(60);
  });
});
