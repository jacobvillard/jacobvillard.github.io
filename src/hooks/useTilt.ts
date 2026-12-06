import { useCallback, type PointerEvent } from "react";
import { prefersReducedMotion } from "./useReducedMotion";

/**
 * Pointer-driven tilt (max ±`degrees`) written straight to CSS variables, so
 * hovering never re-renders React. Pair with the `.tilt` class.
 */
export function useTilt(degrees = 3) {
  const onPointerMove = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      if (event.pointerType !== "mouse" || prefersReducedMotion()) return;
      const el = event.currentTarget;
      const rect = el.getBoundingClientRect();
      const nx = (event.clientX - rect.left) / rect.width - 0.5;
      const ny = (event.clientY - rect.top) / rect.height - 0.5;
      el.style.setProperty("--ry", `${(nx * degrees * 2).toFixed(2)}deg`);
      el.style.setProperty("--rx", `${(-ny * degrees * 2).toFixed(2)}deg`);
    },
    [degrees],
  );
  const onPointerLeave = useCallback((event: PointerEvent<HTMLElement>) => {
    event.currentTarget.style.setProperty("--rx", "0deg");
    event.currentTarget.style.setProperty("--ry", "0deg");
  }, []);
  return { onPointerMove, onPointerLeave };
}
