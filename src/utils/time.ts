export const formatTime = (seconds: number): string => {
  if (!Number.isFinite(seconds) || seconds < 0) return '--:--';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${String(m).padStart(2, '0')}:${s}`;
};

/** Nombre de archivo sin extensión y con guiones bajos convertidos en espacios. */
export const trackNameFromFile = (fileName: string): string =>
  fileName.replace(/\.[^.]+$/, '').replace(/_+/g, ' ').trim() || fileName;
