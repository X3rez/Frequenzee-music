import type { PlayableSource } from '../types';
import { DEMO_RATE, DEMO_SECONDS, renderDemoLoop } from './demoLoop';

export class DemoSource implements PlayableSource {
  readonly duration = DEMO_SECONDS;
  private buffer: AudioBuffer | null = null;
  private node: AudioBufferSourceNode | null = null;
  private startedAt = 0;
  private offset = 0;

  constructor(private readonly ctx: AudioContext, private readonly destinations: AudioNode[]) {}

  prepare(): void {
    if (this.buffer) return;
    const samples = renderDemoLoop();
    this.buffer = this.ctx.createBuffer(1, samples.length, DEMO_RATE);
    this.buffer.copyToChannel(samples, 0);
  }

  get playing(): boolean {
    return this.node !== null;
  }

  get currentTime(): number {
    return this.node ? (this.offset + this.ctx.currentTime - this.startedAt) % DEMO_SECONDS : this.offset;
  }

  async play(): Promise<void> {
    if (this.node) return;
    this.prepare();
    const node = this.ctx.createBufferSource();
    node.buffer = this.buffer;
    node.loop = true;
    for (const d of this.destinations) node.connect(d);
    node.start(0, this.offset);
    this.startedAt = this.ctx.currentTime;
    this.node = node;
  }

  pause(): void {
    if (!this.node) return;
    this.offset = this.currentTime;
    this.node.stop();
    this.node.disconnect();
    this.node = null;
  }

  seek(seconds: number): void {
    const playing = this.node !== null;
    this.pause();
    this.offset = Math.max(0, seconds) % DEMO_SECONDS;
    if (playing) void this.play();
  }
}
