import { lazy, Suspense, useEffect } from 'react';
import { PALETTES } from '@/settings/palettes';
import { useSession } from '@/state/sessionStore';
import { useSettings } from '@/state/settingsStore';
import { Interface } from '@/ui/Interface';
import { Fallback2D } from '@/visualization/Fallback2D';
import { hasWebGL2 } from '@/visualization/support';

const Stage = lazy(() => import('@/visualization/Stage').then((m) => ({ default: m.Stage })));
const supported = hasWebGL2();

export const App = () => {
  const palette = useSettings((s) => s.palette);
  const locale = useSettings((s) => s.locale);

  useEffect(() => {
    document.documentElement.style.setProperty('--signal', PALETTES[palette].accent);
  }, [palette]);
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  useEffect(() => {
    if (!supported) {
      useSession.getState().setWebgl(false);
      useSession.getState().notify('noticeNoWebgl');
    }
  }, []);

  return (
    <>
      {supported ? (
        <Suspense fallback={null}>
          <Stage />
        </Suspense>
      ) : (
        <Fallback2D />
      )}
      <Interface />
    </>
  );
};
