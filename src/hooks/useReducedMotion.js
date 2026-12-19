import { useEffect, useState } from "react";

/**
 * Tracks the user's `prefers-reduced-motion` setting and keeps up with changes
 * made while the page is open.
 *
 * Both games use it to slow their animations down rather than remove the
 * gameplay, so the hook lives here instead of being copy-pasted into each one.
 */
export function useReducedMotion() {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (event) => setReducedMotion(event.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return reducedMotion;
}
