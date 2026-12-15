import { useCallback, useRef, useState } from 'react';

import { SourceError } from '@/data/source';

import { haptic } from './haptics';

export const toSourceError = (e: unknown) => (e instanceof SourceError ? e : new SourceError('unknown', 'Something went wrong. Try again.'));

/**
 * Runs one data-source call at a time and keeps its loading and error state, so every
 * step shows the same busy button, error notice and retry.
 */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<SourceError | null>(null);
  const running = useRef(false);
  const run = useCallback(async (fn: () => Promise<void>) => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      haptic.error();
      setError(toSourceError(e));
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, []);
  return { busy, error, setError, run };
}
