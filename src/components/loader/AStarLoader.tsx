import { useEffect, useRef, useState } from "react";
import { AStarLoaderRenderer, type LoaderPhase } from "@/lib/loader/AStarLoaderRenderer";
import { useInView } from "@/hooks/useInView";
import { usePageVisible } from "@/hooks/usePageVisible";
import { useReducedMotion } from "@/hooks/useReducedMotion";

export interface AStarLoaderProps {
  size?: "sm" | "md" | "lg";
  label?: string;
  showStatus?: boolean;
  progress?: number | null;
  state?: "loading" | "error" | "timeout";
  errorMessage?: string;
  onRetry?: () => void;
  className?: string;
}

const dimensions = {
  sm: "h-10 w-24",
  md: "h-[132px] w-[240px]",
  lg: "aspect-[16/9] w-[min(560px,90vw)]",
} as const;

/** Grid resolution per size, so cells stay legible (≈4px minimum). */
const gridFor = {
  sm: { cols: 14, rows: 6, cellGap: 1 },
  md: { cols: 20, rows: 11, cellGap: 2 },
  lg: { cols: 28, rows: 15, cellGap: 3 },
} as const;

const phaseLabel: Record<LoaderPhase, string> = {
  exploring: "Exploring nodes",
  reconstructing: "Reconstructing route",
  complete: "Path found",
};

/** React host for the reusable canvas A* loading indicator. */
export function AStarLoader({
  size = "md",
  label = "Loading",
  showStatus = size !== "sm",
  progress,
  state = "loading",
  errorMessage,
  onRetry,
  className = "",
}: AStarLoaderProps): JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<AStarLoaderRenderer | null>(null);
  const [phase, setPhase] = useState<LoaderPhase>("exploring");
  const { ref: visibilityRef, inView: isInView } = useInView<HTMLDivElement>();
  const pageVisible = usePageVisible();
  const reducedMotion = useReducedMotion();
  const hasError = state !== "loading";
  const safeProgress = typeof progress === "number" ? Math.min(1, Math.max(0, progress)) : null;

  const shouldRun = !hasError && isInView && pageVisible;
  const shouldRunRef = useRef(shouldRun);
  shouldRunRef.current = shouldRun;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let renderer: AStarLoaderRenderer;
    try {
      renderer = new AStarLoaderRenderer(canvas, { ...gridFor[size], reducedMotion, onPhase: setPhase });
    } catch {
      return; // No canvas 2D (blocked or hardened browser): the text label still shows.
    }
    rendererRef.current = renderer;
    // A renderer recreated after a size/motion change must pick up the current running state.
    renderer.setRunning(shouldRunRef.current);
    return () => {
      renderer.destroy();
      rendererRef.current = null;
    };
  }, [reducedMotion, size]);

  useEffect(() => {
    rendererRef.current?.setRunning(shouldRun);
  }, [shouldRun]);

  return (
    <div
      ref={visibilityRef}
      role="status"
      aria-live="polite"
      aria-busy={state === "loading"}
      aria-label={label}
      className={`font-mono ${className}`}
    >
      <div className={`relative ${dimensions[size]}`}>
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className={`block h-full w-full transition-opacity duration-base ${hasError ? "opacity-30" : ""}`}
        />
        {hasError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-3 text-center text-xs leading-relaxed text-muted">
            <span>{errorMessage || "Couldn't load this - check your connection."}</span>
            {onRetry && (
              <button type="button" className="btn" onClick={onRetry}>
                Retry
              </button>
            )}
          </div>
        )}
      </div>
      {showStatus && !hasError && (
        <div className="mt-2 text-[10px] uppercase tracking-wide text-muted" aria-hidden="true">
          {label} · {phaseLabel[phase]}
        </div>
      )}
      {safeProgress !== null && !hasError && (
        <div className="mt-2 flex items-center gap-2 text-[10px] text-muted">
          <div className="h-px flex-1 bg-line/10">
            <div className="h-px bg-signal" style={{ width: `${safeProgress * 100}%` }} />
          </div>
          <span>{Math.round(safeProgress * 100)}%</span>
        </div>
      )}
    </div>
  );
}

export default AStarLoader;
