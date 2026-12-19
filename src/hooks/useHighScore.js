import { useCallback, useEffect, useRef, useState } from "react";
import { loadNumber, saveNumber } from "../utils/storage";

/**
 * A persisted personal best with "is this a new record?" tracking.
 *
 * Both games had this logic inlined (load on mount, Math.max against a ref,
 * write back, flag a new best), so it lives here now. `record` is stable for a
 * given key, which keeps it safe to list in effect dependency arrays.
 *
 * @param {string} key storage key from SCORE_KEYS
 * @returns {{ best: number, isNewBest: boolean, record: (value: number) => number, reset: () => void }}
 */
export function useHighScore(key) {
  const [best, setBest] = useState(() => loadNumber(key));
  const [isNewBest, setIsNewBest] = useState(false);
  const bestRef = useRef(best);

  // Only ever climbs; a lower score never erases a stored record.
  const record = useCallback(
    (value) => {
      const previous = bestRef.current;
      const next = Math.max(previous, value);
      bestRef.current = next;
      setBest(next);
      setIsNewBest(value > 0 && value > previous);
      saveNumber(key, next);
      return next;
    },
    [key]
  );

  const reset = useCallback(() => setIsNewBest(false), []);

  // Drop the "new best" flag when the component goes back to its ready state.
  useEffect(() => reset, [reset]);

  return { best, isNewBest, record, reset };
}
