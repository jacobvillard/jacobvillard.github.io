import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { allWriting, type WritingKind } from "@/content/writing";
import { Reveal } from "@/components/motion/Reveal";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

const FILTERS: { id: "all" | WritingKind; label: string }[] = [
  { id: "all", label: "All" },
  { id: "technical", label: "Technical" },
  { id: "devlog", label: "Fallen Vestige dev logs" },
  { id: "design", label: "Design" },
];

const formatDate = (iso: string) =>
  new Date(iso.length === 7 ? `${iso}-01` : iso).toLocaleDateString("en-GB", { month: "short", year: "numeric" });

/** Index of every note and imported post, filterable by kind. */
export default function Notes() {
  useDocumentTitle("Writing");
  const entries = useMemo(allWriting, []);
  const [params] = useSearchParams();
  const requested = params.get("kind");
  const [filter, setFilter] = useState<"all" | WritingKind>(() => FILTERS.find((f) => f.id === requested)?.id ?? "all");
  const shown = filter === "all" ? entries : entries.filter((e) => e.kind === filter);

  return (
    <section className="container pb-24 pt-[calc(var(--header-h)+3rem)] md:pt-[calc(var(--header-h)+5rem)]">
      <Link to="/#writing" className="label hover:text-fg">
        ← Home
      </Link>
      <h1 className="mt-8 text-display-xl">
        <Reveal as="span" variant="mask" className="block">
          Writing
        </Reveal>
      </h1>
      <Reveal as="p" index={1} className="mt-5 max-w-[56ch] text-lg text-muted">
        Technical write-ups and development logs. Posts first published on my WordPress blog are kept here in full, each linking back to the
        original.
      </Reveal>

      <div role="group" aria-label="Filter writing" className="mt-12 flex flex-wrap gap-2 border-b pb-6 hairline">
        {FILTERS.map((f) => {
          const count = f.id === "all" ? entries.length : entries.filter((e) => e.kind === f.id).length;
          return (
            <button
              key={f.id}
              type="button"
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={`btn h-8 px-3 text-[0.72rem] ${filter === f.id ? "border-fg bg-fg text-ink" : "text-muted"}`}
            >
              {f.label}
              <span className={filter === f.id ? "text-ink/60" : "text-faint"}>{count}</span>
            </button>
          );
        })}
      </div>

      <ul className="border-b hairline" aria-live="polite">
        {shown.map((entry) => (
          <li key={entry.href}>
            <Link to={entry.href} className="group flex items-start gap-6 border-t py-6 hairline">
              <span className="label w-20 shrink-0 pt-1">{formatDate(entry.date)}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-lg text-fg transition-colors duration-fast group-hover:text-signal md:text-xl">
                  {entry.title}
                </span>
                <span className="mt-1 block text-sm leading-relaxed text-muted">{entry.summary}</span>
                {entry.meta && <span className="mt-2 block font-mono text-[0.7rem] text-faint">{entry.meta}</span>}
              </span>
              <span
                aria-hidden
                className="shrink-0 pt-1 font-mono text-faint transition-transform duration-base ease-out group-hover:translate-x-1 group-hover:text-signal"
              >
                →
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
