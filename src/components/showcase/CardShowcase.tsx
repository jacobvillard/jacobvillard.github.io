import { Suspense, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { Project, ShowcaseId } from "@/content/types";
import { showcases } from "@/content/showcases";
import { AStarLoader } from "@/components/loader/AStarLoader";
import { ErrorBoundary } from "@/components/layout/ErrorBoundary";
import { useInView } from "@/hooks/useInView";
import { showcaseComponents } from "./registry";

/**
 * Space each showcase needs once loaded (measured at 390/768/1024/1440px, rounded down), reserved
 * by the placeholder so a card loading mid-scroll doesn't move what's below it.
 */
const RESERVED: Record<ShowcaseId, string> = {
  astar: "min-h-[840px] md:min-h-[730px] xl:min-h-[700px]",
  potion: "min-h-[1140px] md:min-h-[1060px] lg:min-h-[670px] xl:min-h-[580px]",
  inventory: "min-h-[485px] md:min-h-[480px] lg:min-h-[560px] xl:min-h-[690px]",
};

/**
 * True once the page has fully loaded and the browser is then idle, so the demos never
 * compete with first paint but are ready before anyone navigates down the page.
 */
function useIdle(): boolean {
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    let idleId: number | undefined;
    let timerId: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      if ("requestIdleCallback" in window) idleId = window.requestIdleCallback(() => setIdle(true), { timeout: 4000 });
      else timerId = setTimeout(() => setIdle(true), 1500);
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });
    return () => {
      window.removeEventListener("load", schedule);
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
      if (timerId !== undefined) clearTimeout(timerId);
    };
  }, []);
  return idle;
}

/**
 * A playable showcase inside a homepage project card. The poster stands in until the
 * card is near the viewport or the browser is idle after first paint; only then is the chunk fetched.
 */
export function CardShowcase({ project, id }: { project: Project; id: ShowcaseId }) {
  const { ref, inView } = useInView<HTMLDivElement>({ once: true, rootMargin: "600px 0px 600px 0px" });
  const idle = useIdle();
  const Showcase = showcaseComponents[id];
  const info = showcases[id];
  const placeholder = (
    <div className={`grid place-items-center ${RESERVED[id]}`}>
      <AStarLoader size="sm" label="Loading the playable demo" />
    </div>
  );
  const failed = (
    <div role="alert" className="grid aspect-video place-content-center gap-3 text-center text-sm text-muted">
      The demo didn't load.
      <Link to={`/work/${project.slug}`} className="link">
        Open it on the case study page →
      </Link>
    </div>
  );

  return (
    <figure className="border bg-ink hairline" aria-label={`Playable demo: ${info.title}`}>
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b px-4 py-3 font-mono text-[0.7rem] hairline">
        <span>
          <span className="text-signal">Playable</span>
          <span className="text-faint"> · browser version derived from the original Unity C# source</span>
        </span>
        <Link to={`/work/${project.slug}`} className="link shrink-0 text-muted">
          Source &amp; details →
        </Link>
      </figcaption>
      <p className="border-b px-4 py-2.5 text-[0.8rem] leading-relaxed text-muted hairline">{info.instructions}</p>
      <div ref={ref} className="p-4">
        {inView || idle ? (
          <ErrorBoundary fallback={failed}>
            <Suspense fallback={placeholder}>
              <Showcase variant="card" />
            </Suspense>
          </ErrorBoundary>
        ) : (
          placeholder
        )}
      </div>
    </figure>
  );
}
