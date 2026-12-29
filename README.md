# Frequenzee

Visualizador musical 3D en tiempo real. Todo el audio se procesa en el navegador; nada sale del equipo.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # versión final en dist/
npm test           # análisis de audio, demo, ajustes e idiomas
npm run typecheck
```

`three` está fijado en 0.187.0: `postprocessing` aún no admite 0.188.

## Teclado 

| Tecla | Acción |
|---|---|
| Espacio | Reproducir o pausar |
| ← → | Retroceder o avanzar 5 s |
| ↑ ↓ | Volumen |
| M · F · H | Silenciar · pantalla completa · ocultar interfaz |
| 1–6 | Cambiar de modo |

## Cómo fluye la señal

```
AudioEngine ──► Analyzer ──► audioFrame ──► signalUniforms ──► shaders de cada modo
(archivo, micro, demo)  (bandas, golpes, fases)   (escrito una vez por frame)
```

- `src/audio` no conoce React ni las visualizaciones.
- `src/analysis` convierte el espectro en niveles suavizados, golpes y fases acumuladas.
- `src/visualization` publica la señal, la cámara, el postproceso, la calidad y las transiciones.
- `src/modes` contiene un modo por carpeta.

## Añadir un modo

1. Crea `src/modes/mi-modo/index.tsx` y exporta por defecto un componente que reciba `ModeProps`.
2. Crea el material con `useModeMaterial(reveal, vertex, fragment)` de `src/modes/shared.ts`. Ya trae la señal, la paleta y la entrada y salida del modo, y libera sus recursos al desmontarse.
3. En el shader, incluye lo que necesites:
   - `#include <fz_signal>`: `uBass`, `uMid`, `uTreble`, `uEnergy`, `uBeat` (movimiento), `uFlash` (luz, máximo 3 por segundo), fases, espectro y onda.
   - `#include <fz_palette>`, `<fz_noise>`, `<fz_common>`: color, ruido y utilidades.
4. Suma su entrada en `src/modes/registry.ts`:
   - `camera.framing`: `object` para una figura centrada, `space` si la cámara está dentro de la escena.
   - `pixelScale`: menos de 1 si el shader es caro por píxel.

El selector, el teclado, las transiciones, los ajustes y la calidad funcionan sin tocar nada más.

Dos reglas que evitan problemas reales:
- Usa las fases (`uTime`, `uBassPhase`…) para animar. Multiplicar el tiempo por un nivel de audio da saltos.
- No llames a `pow` con una base que pueda ser 0 o negativa: en algunas GPU da NaN y el bloom pinta toda la pantalla de blanco. Para brillos usa `gloss`.

## Calidad

`src/visualization/quality.ts` limita los píxeles por frame, que es lo que frena a una GPU integrada. En Auto, cada modo recuerda el nivel que tu equipo sostiene.

## Comprobaciones

Añade `?2d` a la dirección para ver el osciloscopio que se usa cuando no hay WebGL 2.
