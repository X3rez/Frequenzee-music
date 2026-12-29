import { Analyzer } from '@/analysis/analyzer';
import { audioFrame } from '@/analysis/AudioFrame';
import { AudioEngine } from './AudioEngine';

export const engine = new AudioEngine();
export const analyzer = new Analyzer(engine, audioFrame);

// En desarrollo, una recarga en caliente no debe dejar sonando el motor anterior.
if (import.meta.hot) {
  import.meta.hot.dispose(() => engine.dispose());
  import.meta.hot.accept(() => location.reload());
}
