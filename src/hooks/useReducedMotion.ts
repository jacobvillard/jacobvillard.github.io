import { useEffect, useState } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

/** Non-hook check for imperative code (canvas renderers, boot script). */
export const prefersReducedMotion = (): boolean =>
  typeof window !== "undefined" && window.matchMedia?.(QUERY).matches === true;

/** Tracks the user's reduced-motion preference and updates if it changes. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(prefersReducedMotion);
  useEffect(() => {
    const mq = window.matchMedia(QUERY);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}
