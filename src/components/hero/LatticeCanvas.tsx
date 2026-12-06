import { useEffect, useRef, useState } from "react";
import { useInView } from "@/hooks/useInView";
import { usePageVisible } from "@/hooks/usePageVisible";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { LatticeRenderer } from "./lattice/LatticeRenderer";

/**
 * React host for the hero lattice. Lazy-loaded (see Hero.tsx) so the canvas
 * code never blocks first paint. Pauses when off-screen or the tab is hidden.
 */
export default function LatticeCanvas({ className = "" }: { className?: string }) {
  const { ref: canvasRef, inView } = useInView<HTMLCanvasElement>({ rootMargin: "0px" });
  const pageVisible = usePageVisible();
  const reduced = useReducedMotion();
  const rendererRef = useRef<LatticeRenderer | null>(null);
  const [drawn, setDrawn] = useState(false);
  const shouldRun = inView && pageVisible;
  const shouldRunRef = useRef(shouldRun);
  shouldRunRef.current = shouldRun;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const wide = window.innerWidth >= 1024;
    const renderer = new LatticeRenderer(canvas, {
      nodeCount: window.innerWidth < 768 ? 70 : 140,
      reducedMotion: reduced,
      centreX: wide ? 0.72 : 0.5,
      onFirstFrame: () => setDrawn(true),
    });
    rendererRef.current = renderer;
    // A renderer recreated after a reduced-motion change must pick up the current running state.
    renderer.setRunning(shouldRunRef.current);

    const resizeObserver = new ResizeObserver(() => renderer.resize());
    resizeObserver.observe(canvas);

    // Subtle parallax on fine pointers only; rAF-throttled.
    let frame = 0;
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const onPointer = (event: PointerEvent) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const rect = canvas.getBoundingClientRect();
        renderer.setPointer(((event.clientX - rect.left) / rect.width) * 2 - 1, ((event.clientY - rect.top) / rect.height) * 2 - 1);
      });
    };
    if (finePointer && !reduced) window.addEventListener("pointermove", onPointer, { passive: true });

    return () => {
      window.removeEventListener("pointermove", onPointer);
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      renderer.destroy();
      rendererRef.current = null;
    };
  }, [canvasRef, reduced]);

  useEffect(() => {
    rendererRef.current?.setRunning(shouldRun);
  }, [shouldRun]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`absolute inset-0 h-full w-full transition-opacity duration-[1200ms] ease-out ${drawn ? "opacity-100" : "opacity-0"} ${className}`}
    />
  );
}
