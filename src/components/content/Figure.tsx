import type { ReactNode } from "react";

/** Image figure for case studies; lazy-loaded, framed with a hairline. */
export function Figure({ src, alt, caption, wide = false }: { src: string; alt: string; caption?: ReactNode; wide?: boolean }) {
  return (
    <figure className={`my-10 ${wide ? "max-w-none" : ""}`}>
      <div className="border bg-surface p-2 hairline">
        <img src={src} alt={alt} loading="lazy" decoding="async" className="w-full" />
      </div>
      {caption && <figcaption className="mt-3 text-sm leading-relaxed text-muted">{caption}</figcaption>}
    </figure>
  );
}

/** A highlighted aside for decisions and trade-offs. */
export function Callout({ label, children }: { label: string; children: ReactNode }) {
  return (
    <aside className="my-10 border-l-2 border-signal/60 bg-surface/60 py-4 pl-5 pr-4">
      <p className="label mb-2 text-signal">{label}</p>
      <div className="text-[0.97rem] leading-relaxed text-fg/85">{children}</div>
    </aside>
  );
}
