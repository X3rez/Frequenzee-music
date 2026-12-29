export const hasWebGL2 = (): boolean => {
  // `?2d` fuerza el modo de respaldo para poder probarlo en cualquier equipo.
  if (new URLSearchParams(location.search).has('2d')) return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return gl !== null;
  } catch {
    return false;
  }
};
