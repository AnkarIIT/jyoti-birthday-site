import { useCallback, useEffect, useRef, useState } from "react";
import { loadJSON, saveJSON } from "../utils/storage";

/**
 * `useState` that survives a reload.
 *
 * Hydrates from localStorage on first render, writes back on every change, and
 * tolerates browsers where storage is unavailable (private mode, quota) by
 * falling back to plain in-memory state.
 *
 * Saves are debounced so dragging a slider doesn't hammer localStorage, and the
 * latest value is flushed if the tab is hidden or unloaded mid-burst.
 *
 * @param {string} key    storage key (use SCORE_KEYS)
 * @param {*}      initial default when nothing is stored
 */
export function usePersistentState(key, initial) {
  const [value, setValue] = useState(() => loadJSON(key, initial));

  // Latest value, so the debounced writer and unload flush never see a stale
  // closure (this is the pattern the games already use for scores).
  const latestRef = useRef(value);
  latestRef.current = value;

  // Read through a ref so the hydration effect can depend on `key` alone
  // without re-running (and re-resetting) whenever the caller passes a fresh
  // default literal.
  const initialRef = useRef(initial);
  initialRef.current = initial;

  const timerRef = useRef(null);

  const flush = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    saveJSON(key, latestRef.current);
  }, [key]);

  useEffect(() => {
    setValue(loadJSON(key, initialRef.current));
  }, [key]);

  const update = useCallback(
    (next) => {
      setValue((prev) => {
        const resolved = typeof next === "function" ? next(prev) : next;
        latestRef.current = resolved;
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
          timerRef.current = null;
          saveJSON(key, resolved);
        }, 250);
        return resolved;
      });
    },
    [key]
  );

  // Don't lose the last few hundred milliseconds of input.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onHide);
      flush();
    };
  }, [flush]);

  return [value, update, flush];
}
