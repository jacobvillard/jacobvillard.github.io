import { useState } from "react";
import type { Media as MediaData } from "@/content/types";
import { PotionPipelineDiagram } from "./PotionPipelineDiagram";
import { youtubePoster } from "./thumbnail";

interface MediaProps {
  media: MediaData;
  className?: string;
  /** Eager-load images above the fold. */
  priority?: boolean;
  /** Load the YouTube player immediately (used after an explicit "watch" click). */
  startPlaying?: boolean;
}

/**
 * Renders project media. YouTube uses a "lite" facade: only a poster image is
 * loaded until the visitor presses play, which saves ~1MB of player JS per
 * embed and keeps the homepage fast.
 */
export function Media({ media, className = "", priority = false, startPlaying = false }: MediaProps) {
  const [playing, setPlaying] = useState(startPlaying);
  const frame = `relative aspect-video w-full overflow-hidden bg-surface ${className}`;

  if (media.type === "diagram") {
    return (
      <div className={frame} role="img" aria-label={media.alt}>
        <PotionPipelineDiagram />
      </div>
    );
  }

  if (media.type === "image") {
    return (
      <div className={frame}>
        <img
          src={media.src}
          alt={media.alt}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-slow ease-out group-hover:scale-[1.02]"
        />
      </div>
    );
  }

  const poster = media.poster ?? youtubePoster(media.src);
  if (playing) {
    return (
      <div className={frame}>
        <iframe
          // vq=hd1080 asks for 1080p. YouTube treats it as a hint, not a guarantee: the player still adapts to bandwidth.
          src={`https://www.youtube-nocookie.com/embed/${media.src}?autoplay=1&rel=0&vq=hd1080`}
          title={media.alt}
          allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="absolute inset-0 h-full w-full"
        />
      </div>
    );
  }
  return (
    <div className={frame}>
      <img
        src={poster}
        alt=""
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        className="h-full w-full scale-[1.01] object-cover opacity-80 transition-[transform,opacity] duration-slow ease-out group-hover:scale-[1.035] group-hover:opacity-95"
      />
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setPlaying(true);
        }}
        className="absolute bottom-3 left-3 flex h-9 items-center gap-2 bg-ink/85 px-3 font-mono text-[0.72rem] text-fg backdrop-blur-sm transition-colors duration-fast hover:bg-fg hover:text-ink"
        aria-label={`Play video: ${media.alt}`}
      >
        <svg width="8" height="10" viewBox="0 0 8 10" aria-hidden>
          <path d="M0 0l8 5-8 5z" fill="currentColor" />
        </svg>
        {media.playLabel ?? "Play footage"}
      </button>
    </div>
  );
}
