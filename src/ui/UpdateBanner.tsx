import { useEffect, useState } from 'react';
import type { AppUpdate } from '@/platform';
import { Button } from './components';
import { useApp } from './state/AppState';

/** How often a running app looks for a new version, besides once at start. */
const CHECK_EVERY_MS = 6 * 60 * 60 * 1000;

/**
 * "Version 1.2.0 is ready" across the top of the window, in the desktop app
 * only. Installing downloads the new installer, runs it quietly and restarts
 * the app; Later hides the bar until the next start.
 */
export function UpdateBanner() {
  const { platform } = useApp();
  const [update, setUpdate] = useState<AppUpdate | null>(null);
  const [hidden, setHidden] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  useEffect(() => {
    const check = platform.checkForUpdate;
    if (!check) return;
    let stopped = false;
    const look = () =>
      void check()
        .then((found) => {
          if (!stopped && found) setUpdate(found);
        })
        // Offline, or GitHub unreachable: try again at the next check.
        .catch(() => undefined);
    look();
    const timer = window.setInterval(look, CHECK_EVERY_MS);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [platform]);

  if (!update || hidden) return null;

  const install = async () => {
    setFailed(null);
    setProgress(0);
    try {
      await update.install((fraction) => setProgress(fraction));
    } catch (err) {
      setProgress(null);
      setFailed(err instanceof Error ? err.message : String(err));
    }
  };

  const busy = progress !== null;
  return (
    <div className="update-bar" role="status">
      <span>
        {failed
          ? `The update didn't install: ${failed}`
          : busy
            ? `Downloading version ${update.version}… ${Math.round(progress * 100)}%. The app restarts when it's done.`
            : `Version ${update.version} of APG Excuse Letters is ready.`}
      </span>
      <span className="row row--tight">
        <Button size="small" variant="primary" busy={busy} onClick={() => void install()}>
          {failed ? 'Try again' : 'Install and restart'}
        </Button>
        {busy ? null : (
          <Button size="small" variant="ghost" onClick={() => setHidden(true)}>
            Later
          </Button>
        )}
      </span>
    </div>
  );
}
