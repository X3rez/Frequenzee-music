import { AudioError } from '../types';

export class MicSource {
  private stream: MediaStream | null = null;
  private node: MediaStreamAudioSourceNode | null = null;

  async open(ctx: AudioContext, destination: AudioNode, isCurrent: () => boolean, onEnded: () => void): Promise<boolean> {
    if (!navigator.mediaDevices?.getUserMedia) throw new AudioError('noticeMicFailed');
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
    } catch (error) {
      if (!isCurrent()) return false;
      const name = error instanceof DOMException ? error.name : '';
      if (name === 'NotAllowedError' || name === 'SecurityError') throw new AudioError('noticeMicDenied');
      if (name === 'NotFoundError') throw new AudioError('noticeMicMissing');
      throw new AudioError('noticeMicFailed');
    }
    if (!isCurrent()) {
      stream.getTracks().forEach((track) => track.stop());
      return false;
    }
    this.close();
    this.stream = stream;
    this.node = ctx.createMediaStreamSource(stream);
    // Solo al análisis: enviarlo a los altavoces provocaría acoples.
    this.node.connect(destination);
    stream.getAudioTracks()[0]?.addEventListener('ended', () => {
      if (this.stream === stream) onEnded();
    });
    return true;
  }

  close(): void {
    this.node?.disconnect();
    this.node = null;
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
  }
}
