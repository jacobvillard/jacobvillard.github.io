import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { archive } from "@/content/projects";
import type { ArchiveProject } from "@/content/types";
import { Media } from "@/components/media/Media";
import { Reveal } from "@/components/motion/Reveal";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

const FILTERS = ["All", "Unity", "Unreal", "Tools", "Design", "Web"] as const;
type Filter = (typeof FILTERS)[number];

function ArchiveItem({ item }: { item: ArchiveProject }) {
  return (
    <article id={item.id} className="group flex scroll-mt-[calc(var(--header-h)+2rem)] flex-col">
      {item.media && <Media media={item.media} className="border hairline" />}
      <div className="mt-4 flex items-baseline justify-between gap-3">
        <h2 className="text-xl">{item.title}</h2>
        <span className="label shrink-0">
          {item.category}
          {item.year ? ` · ${item.year}` : ""}
        </span>
      </div>
      <p className="mt-2 leading-relaxed text-muted">{item.description}</p>
      <div className="mt-auto flex flex-wrap items-center gap-2 pt-5">
        {item.note && (
          <Link to={item.note} className="btn h-9 px-3 text-[0.75rem]">
            Write-up →
          </Link>
        )}
        {item.links.map((l) =>
          l.href.startsWith("/") ? (
            <a key={l.href} href={l.href} className="btn h-9 px-3 text-[0.75rem]" target="_blank" rel="noopener">
              {l.label} ↗
            </a>
          ) : (
            <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className="btn h-9 px-3 text-[0.75rem]">
              {l.label} ↗
            </a>
          ),
        )}
      </div>
    </article>
  );
}

/** Secondary collection: older and smaller work, kept and filterable. */
export default function Archive() {
  useDocumentTitle("Archive");
  const [filter, setFilter] = useState<Filter>("All");
  const items = useMemo(() => (filter === "All" ? archive : archive.filter((a) => a.category === filter)), [filter]);

  return (
    <section className="container pb-24 pt-[calc(var(--header-h)+3rem)] md:pt-[calc(var(--header-h)+5rem)]">
      <Link to="/#work" className="label hover:text-fg">
        ← Selected work
      </Link>
      <h1 className="mt-8 text-display-xl">
        <Reveal as="span" variant="mask" className="block">
          Archive
        </Reveal>
      </h1>
      <Reveal as="p" index={1} className="mt-5 max-w-[52ch] text-lg text-muted">
        Prototypes, tools, coursework and earlier projects, kept here because they show how I got to the work on the homepage.
      </Reveal>

      <div role="group" aria-label="Filter by category" className="mt-12 flex flex-wrap gap-2 border-b pb-6 hairline">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={`btn h-8 px-3 text-[0.72rem] ${filter === f ? "border-fg bg-fg text-ink" : "text-muted"}`}
          >
            {f}
            <span className={filter === f ? "text-ink/60" : "text-faint"}>
              {f === "All" ? archive.length : archive.filter((a) => a.category === f).length}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-12 grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3" aria-live="polite">
        {items.map((item) => (
          <ArchiveItem key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}
