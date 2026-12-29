import { useRef } from 'react';
import { useT } from '@/i18n/useT';
import { useSession } from '@/state/sessionStore';
import { openFiles, toggleDemo, toggleMic } from './actions';

const ACCEPT = 'audio/*,.mp3,.wav,.ogg,.oga,.opus,.m4a,.aac,.flac';

/** Las tres fuentes: archivo, micrófono y demo. */
export const SourcePicker = ({ prominent = false }: { prominent?: boolean }) => {
  const t = useT();
  const input = useRef<HTMLInputElement>(null);
  const source = useSession((s) => s.source);
  const loading = useSession((s) => s.pending === 'file');
  const link =
    'min-h-11 border-b border-transparent text-dim transition-colors hover:text-paper aria-pressed:text-signal';

  return (
    <div className={`pointer-events-auto flex flex-wrap items-center ${prominent ? 'gap-x-7 text-body' : 'gap-x-5 text-label'}`}>
      <input
        ref={input}
        type="file"
        accept={ACCEPT}
        hidden
        onChange={(e) => {
          if (e.currentTarget.files) openFiles(e.currentTarget.files);
          // Permite volver a elegir el mismo archivo.
          e.currentTarget.value = '';
        }}
      />
      <button
        type="button"
        onClick={() => input.current?.click()}
        className={prominent ? 'min-h-12 bg-paper px-6 text-void transition-colors hover:bg-signal' : link}
      >
        {loading ? t('loading') : t(source === 'file' ? 'changeAudio' : 'loadAudio')}
      </button>
      <button type="button" className={link} aria-pressed={source === 'mic'} onClick={toggleMic}>
        {t(source === 'mic' ? 'stopMicrophone' : 'microphone')}
      </button>
      <button type="button" className={link} aria-pressed={source === 'demo'} onClick={toggleDemo}>
        {t(source === 'demo' ? 'exitDemo' : 'demo')}
      </button>
    </div>
  );
};
