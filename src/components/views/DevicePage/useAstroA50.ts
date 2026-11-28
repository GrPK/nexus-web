import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchAstroA50, type AstroA50State } from '../../../api/astroA50';

export const ASTRO_A50_POLL_MS = 5000;
// How long a failure notice stays when nothing else clears it.
const NOTICE_MS = 6000;
export const ASTRO_A50_FAILED_KEY = 'devices.astroA50.failed';

type Change = () => Promise<AstroA50State | null>;

/**
 * The A50's state, polled, plus `change` to send a write. Every request takes the next sequence
 * number and only a reply newer than the last one applied is shown, so a slow or out-of-order reply
 * never puts older state back. A poll that began before a write started is dropped, and polls pause
 * while a write is in flight. A failed poll keeps the last state and only flags the failure.
 */
export function useAstroA50() {
  const [state, setState] = useState<AstroA50State | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const alive = useRef(true);
  const seq = useRef(0);
  const applied = useRef(0);
  const lastWrite = useRef(0);
  const writing = useRef(0);
  const noticeTimer = useRef(0);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      window.clearTimeout(noticeTimer.current);
    };
  }, []);

  const report = useCallback((key: string) => {
    window.clearTimeout(noticeTimer.current);
    setFailure(key);
    noticeTimer.current = window.setTimeout(() => setFailure(null), NOTICE_MS);
  }, []);

  useEffect(() => {
    const ctl = new AbortController();
    let busy = false;
    const load = () => {
      if (busy || writing.current > 0) return;
      busy = true;
      const mine = ++seq.current;
      void fetchAstroA50(ctl.signal)
        .catch(() => null)
        .then(next => {
          busy = false;
          if (ctl.signal.aborted || !alive.current) return;
          if (!next) {
            setLoadFailed(true);
            return;
          }
          setLoadFailed(false);
          if (mine > lastWrite.current && mine > applied.current && writing.current === 0) {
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

  /** Sends one change; true when the headset took it. The state shown is the one read back after it. */
  const change = useCallback(async (call: Change) => {
    const mine = ++seq.current;
    lastWrite.current = mine;
    writing.current += 1;
    let next: AstroA50State | null = null;
    try {
      next = await call().catch(() => null);
    } finally {
      writing.current -= 1;
    }
    if (!alive.current) return false;
    if (!next) {
      report(ASTRO_A50_FAILED_KEY);
      return false;
    }
    if (mine > applied.current) {
      applied.current = mine;
      setState(next);
    }
    return true;
  }, [report]);

  return { state, loadFailed, failure, change };
}
