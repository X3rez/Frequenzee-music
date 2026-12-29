import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Inspección desde la consola, solo en desarrollo. No llega a la versión final.
if (import.meta.env.DEV) {
  void Promise.all([
    import('@/audio'), import('@/analysis/AudioFrame'), import('@/state/sessionStore'), import('@/state/settingsStore'),
  ]).then(([{ engine }, { audioFrame }, { useSession }, { useSettings }]) => {
    Object.assign(window, { __frequenzee: { engine, audioFrame, useSession, useSettings } });
  });
}
