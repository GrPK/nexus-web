import { useEffect, useRef, useState } from 'react';
import { fetchAstroA50, type AstroA50State } from '../../../api/astroA50';

export const ASTRO_A50_POLL_MS = 5000;

/**
 * The A50's state, polled. Read-only: there is nothing to write. A poll that fails keeps the
 * last state on screen and only flags the failure; the next good poll clears it. A reply that
 * arrives after a newer one was applied is dropped.
 */
export function useAstroA50() {
  const [state, setState] = useState<AstroA50State | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const seq = useRef(0);
  const applied = useRef(0);

  useEffect(() => {
    const ctl = new AbortController();
    let busy = false;
    const load = () => {
      if (busy) return;
      busy = true;
      const mine = ++seq.current;
      void fetchAstroA50(ctl.signal)
        .catch(() => null)
        .then(next => {
          busy = false;
          if (ctl.signal.aborted) return;
          if (!next) {
            setLoadFailed(true);
            return;
          }
          setLoadFailed(false);
          if (mine > applied.current) {
            applied.current = mine;
            setState(next);
          }
        });
    };
    load();
    const timer = window.setInterval(load, ASTRO_A50_POLL_MS);
    return () => {
      window.clearInterval(timer);
      ctl.abort();
    };
  }, []);

  return { state, loadFailed };
}
