import { versions } from "@/content/versions";
import { Reveal } from "@/components/motion/Reveal";
import { SectionHeader } from "@/components/layout/SectionHeader";
import { terminalController } from "@/features/terminal/controller";
import { useTilt } from "@/hooks/useTilt";
import type { PortfolioVersion } from "@/content/types";

function VersionCard({ v, i, last }: { v: PortfolioVersion; i: number; last: boolean }) {
  const tilt = useTilt(3);
  const launchProps = v.current ? {} : { target: "_blank", rel: "noopener noreferrer" };
  return (
    <li className="relative">
      {/* Node on the timeline rail. */}
      <Reveal variant="scale" index={i * 2} className="relative z-10 mb-6 flex items-center gap-3">
        <span className={`grid h-3 w-3 place-items-center border ${v.current ? "border-path" : "border-line/40 bg-ink"}`} aria-hidden>
          {v.current && <span className="h-1.5 w-1.5 bg-path" />}
        </span>
        <span className={`font-mono text-sm ${v.current ? "text-path" : "text-fg"}`}>v{v.version}</span>
        {v.current && <span className="chip border-path/40 text-path">current</span>}
        {/* Timeline connector (desktop): from this label across the column gap (gap-8 = 2rem) to the next version. */}
        {!last && (
          <Reveal as="span" variant="draw-x" index={i * 2 + 1} aria-hidden className="-mr-8 hidden h-px flex-1 bg-line/20 lg:block" />
        )}
      </Reveal>

      <Reveal index={i * 2 + 1}>
        <a
          href={v.href}
          {...launchProps}
          className="group block"
          aria-label={`Launch portfolio version ${v.version}${v.current ? " (current)" : " in a new tab"}`}
        >
          <div
            className={`tilt relative aspect-[4/3] overflow-hidden border bg-surface ${v.current ? "border-path/50" : "hairline"}`}
            {...tilt}
          >
            <img
              src={v.screenshot}
              alt={`Screenshot of portfolio v${v.version}`}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover object-top opacity-85 transition-[transform,opacity] duration-slow ease-out group-hover:scale-[1.03] group-hover:opacity-100"
            />
            <span className="absolute bottom-2 left-2 bg-ink/85 px-2 py-1 font-mono text-[0.7rem] text-fg opacity-0 transition-opacity duration-base group-hover:opacity-100 group-focus-visible:opacity-100">
              {v.current ? "You are here" : "Launch version ↗"}
            </span>
          </div>
        </a>
        <p className="label mt-5">{v.period}</p>
        <h3 className="mt-2 text-xl">{v.name}</h3>
        <p className="mt-2 text-sm leading-relaxed text-muted">{v.description}</p>
        <ul className="mt-4 space-y-1.5 text-sm text-fg/80">
          {v.improvements.map((imp) => (
            <li key={imp} className="flex gap-2">
              <span className="text-signal" aria-hidden>
                +
              </span>
              {imp}
            </li>
          ))}
        </ul>
        <p className="mt-4 font-mono text-[0.7rem] text-faint">{v.stack.join(" · ")}</p>
        <div className="mt-5 flex items-center gap-4">
          {v.current ? (
            <span className="btn pointer-events-none border-path/40 text-path">Current version</span>
          ) : (
            <a href={v.href} {...launchProps} className="btn">
              Launch v{v.version.split(".")[0]}{" "}
              <span className="arrow" aria-hidden>
                ↗
              </span>
            </a>
          )}
        </div>
      </Reveal>
    </li>
  );
}

export function Versions() {
  return (
    <section id="versions" aria-labelledby="versions-title" className="border-t bg-surface/40 py-24 hairline md:py-32">
      <div className="container">
        <SectionHeader
          index="06"
          label="Portfolio history"
          title={<span id="versions-title">Four versions of this site, all still running.</span>}
          intro="This site has been rebuilt as my skills grew: from static HTML with a canvas mini-game, to a single page with its first command line, to React, to this. Every earlier version is archived and fully working."
          aside={
            <button type="button" className="link font-mono text-[0.8rem]" onClick={() => terminalController.open("verhistory")}>
              <span className="text-signal">$</span> verhistory
            </button>
          }
        />
        <ol className="grid gap-16 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          {versions.map((v, i) => (
            <VersionCard key={v.version} v={v} i={i} last={i === versions.length - 1} />
          ))}
        </ol>
      </div>
    </section>
  );
}
