import { type DependencyList, useEffect, useMemo } from 'react';

interface Disposable { dispose(): void }

const alive = new WeakSet<Disposable>();

/**
 * `useMemo` para recursos de GPU: los libera al desmontar o al cambiar `deps`.
 * Espera un turno antes de hacerlo, porque React puede volver a montar el
 * componente al instante y reutilizar el mismo objeto (StrictMode).
 */
export const useDisposable = <T extends Disposable>(create: () => T, deps: DependencyList): T => {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const value = useMemo(create, deps);
  useEffect(() => {
    alive.add(value);
    return () => {
      alive.delete(value);
      setTimeout(() => {
        if (!alive.has(value)) value.dispose();
      }, 0);
    };
  }, [value]);
  return value;
};
