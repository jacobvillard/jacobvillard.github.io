import { lazy, Suspense, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { profile } from "@/content/profile";
import { projects } from "@/content/projects";
import { LatticeFallback } from "@/components/hero/LatticeFallback";
import { terminalController } from "@/features/terminal/controller";

const LatticeCanvas = lazy(() => import("@/components/hero/LatticeCanvas"));

/** Only start the canvas when the browser can afford it. */
function useCanvasAllowed() {
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const lowCores = (navigator.hardwareConcurrency ?? 8) <= 2;
    const hasCanvas = !!document.createElement("canvas").getContext("2d");
    setAllowed(hasCanvas && !saveData && !lowCores);
  }, []);
  return allowed;
}

export function Hero() {
  const canvasAllowed = useCanvasAllowed();
  const lead = projects[0];

  return (
    <section id="top" aria-labelledby="hero-title" className="relative flex min-h-[100svh] flex-col overflow-hidden pt-[var(--header-h)]">
      {/* Lattice layer: static SVG first, canvas swaps in once its chunk loads. */}
      <div className="pointer-events-none absolute inset-0 opacity-40 lg:left-[30%] lg:opacity-100" aria-hidden>
        {canvasAllowed ? (
          <Suspense fallback={<LatticeFallback className="absolute inset-0 h-full w-full opacity-60" />}>
            <LatticeCanvas className="[mask-image:linear-gradient(to_right,transparent,black_25%)] lg:[mask-image:linear-gradient(to_right,transparent,black_30%)]" />
          </Suspense>
        ) : (
          <LatticeFallback className="absolute inset-0 h-full w-full opacity-60" />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-ink" />
      </div>
      <div className="pointer-events-none absolute inset-0 bg-ink/60 lg:hidden" aria-hidden />

      <div className="container relative flex flex-1 flex-col justify-center py-16">
        <div className="max-w-[46rem]">
          <p className="hero-in label mb-8 flex flex-wrap items-center gap-x-3 gap-y-1" style={{ "--d": "0ms" } as React.CSSProperties}>
            <span className="inline-block h-1.5 w-1.5 bg-signal" aria-hidden />
            {profile.currentPosition.title} · {profile.currentPosition.company}
            <span className="text-faint">/</span>
            {profile.location}
          </p>

          <h1 id="hero-title" className="text-display-xl">
            <span className="hero-line block overflow-hidden">
              <span className="block" style={{ "--d": "80ms" } as React.CSSProperties}>
                Jacob Villard
              </span>
            </span>
            <span className="hero-line block overflow-hidden text-muted">
              <span className="block" style={{ "--d": "180ms" } as React.CSSProperties}>
                Games programmer<span className="text-signal">.</span>
              </span>
            </span>
          </h1>

          <p
            className="hero-in mt-8 max-w-[38rem] text-lg leading-relaxed text-fg/80 md:text-xl"
            style={{ "--d": "320ms" } as React.CSSProperties}
          >
            {profile.intro}
          </p>

          <dl
            className="hero-in mt-10 grid max-w-[40rem] grid-cols-2 gap-px border hairline bg-line/10 sm:grid-cols-3"
            style={{ "--d": "420ms" } as React.CSSProperties}
          >
            {[
              ["Degree", "BSc Games Design & Production, First-Class"],
              ["Core stack", profile.coreStack.join(" · ")],
              ["Shipped", `${lead.title} on Steam`],
            ].map(([term, value]) => (
              <div key={term} className="bg-ink p-4 last:col-span-2 sm:last:col-span-1">
                <dt className="label mb-1.5">{term}</dt>
                <dd className="text-sm leading-snug text-fg">{value}</dd>
              </div>
            ))}
          </dl>

          <div className="hero-in mt-10 flex flex-wrap items-center gap-3" style={{ "--d": "520ms" } as React.CSSProperties}>
            <a href="#work" className="btn btn-primary">
              View selected work{" "}
              <span className="arrow" aria-hidden>
                →
              </span>
            </a>
            <Link to="/cv" className="btn">
              CV
            </Link>
            <a href={profile.links.github} target="_blank" rel="noopener noreferrer" className="btn">
              GitHub{" "}
              <span aria-hidden className="text-faint">
                ↗
              </span>
            </a>
            <a href={profile.links.linkedin} target="_blank" rel="noopener noreferrer" className="btn">
              LinkedIn{" "}
              <span aria-hidden className="text-faint">
                ↗
              </span>
            </a>
          </div>
        </div>
      </div>

      <div className="container relative flex items-end justify-between pb-8">
        <p className="hero-in label hidden sm:block" style={{ "--d": "700ms" } as React.CSSProperties}>
          The graph behind this text is running a real A* search
          <span className="text-faint"> — </span>
          <Link
            to="/lab/pathfinding"
            className="pointer-events-auto text-fg underline decoration-line/30 underline-offset-4 hover:text-signal"
          >
            try it yourself
          </Link>
        </p>
        <button
          type="button"
          onClick={() => terminalController.open("help")}
          className="hero-in label pointer-events-auto hover:text-fg"
          style={{ "--d": "760ms" } as React.CSSProperties}
        >
          <span className="text-signal">$</span>{" "}
          <span className="hidden [@media(pointer:fine)]:inline">
            press <kbd className="border hairline px-1 text-fg">`</kbd> for
          </span>
          <span className="[@media(pointer:fine)]:hidden">open</span> the terminal
        </button>
      </div>
    </section>
  );
}
