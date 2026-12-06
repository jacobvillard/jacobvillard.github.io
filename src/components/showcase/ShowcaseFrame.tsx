import { useState, type ReactNode } from "react";
import type { ShowcaseInfo } from "@/content/showcases";
import type { Media as MediaData } from "@/content/types";
import { Media } from "@/components/media/Media";

interface ShowcaseFrameProps {
  info: ShowcaseInfo;
  /** The project's original footage, offered below the showcase. */
  footage?: MediaData;
  children: ReactNode;
}

/**
 * Frames an interactive showcase. It says plainly that the piece is a small
 * browser re-implementation derived from the original Unity source, links each
 * source file, and lists what was simplified.
 */
export function ShowcaseFrame({ info, footage, children }: ShowcaseFrameProps) {
  const [showFootage, setShowFootage] = useState(false);

  return (
    <figure className="border hairline" aria-labelledby="showcase-title">
      <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b px-4 py-3 hairline md:px-6">
        <p id="showcase-title" className="font-mono text-[0.72rem] uppercase tracking-[0.14em] text-signal">
          Interactive showcase · {info.title}
        </p>
        <p className="font-mono text-[0.72rem] text-muted">Browser re-implementation derived from the original Unity C# source</p>
      </header>

      <p className="px-4 pt-4 text-sm text-muted md:px-6">{info.instructions}</p>
      <div className="p-4 md:p-6">{children}</div>

      <figcaption className="grid gap-6 border-t px-4 py-5 text-sm hairline md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] md:px-6">
        <div>
          <p className="label mb-2">Derived from</p>
          <ul className="flex flex-wrap gap-x-4 gap-y-1">
            {info.sources.map((source) => (
              <li key={source.href}>
                <a href={source.href} target="_blank" rel="noopener noreferrer" className="link font-mono text-[0.78rem]">
                  {source.label} ↗
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="label mb-2">What's different in the browser</p>
          <ul className="list-none space-y-1.5 text-muted">
            {info.simplified.map((line) => (
              <li
                key={line}
                className="relative pl-4 before:absolute before:left-0 before:top-[0.6em] before:h-px before:w-2 before:bg-line/40"
              >
                {line}
              </li>
            ))}
          </ul>
        </div>
      </figcaption>

      {footage?.type === "youtube" && (
        <div className="border-t px-4 py-4 hairline md:px-6">
          {showFootage ? (
            <Media media={footage} startPlaying />
          ) : (
            <button type="button" className="btn" onClick={() => setShowFootage(true)}>
              Watch the original Unity footage
            </button>
          )}
        </div>
      )}
    </figure>
  );
}
