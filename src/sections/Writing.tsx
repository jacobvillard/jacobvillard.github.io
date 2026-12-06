import { Link } from "react-router-dom";
import { articles } from "@/content/articles";
import { allWriting } from "@/content/writing";
import { Reveal } from "@/components/motion/Reveal";
import { SectionHeader } from "@/components/layout/SectionHeader";

const writingCount = allWriting().length;

const formatDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { month: "short", year: "numeric" });

export function Writing() {
  return (
    <section id="writing" aria-labelledby="writing-title" className="container py-24 md:py-32">
      <SectionHeader
        index="05"
        label="Writing"
        title={<span id="writing-title">Technical writing and dev logs.</span>}
        aside={
          <Link to="/notes" className="btn">
            All {writingCount} posts{" "}
            <span className="arrow" aria-hidden>
              →
            </span>
          </Link>
        }
      />
      <ul className="border-t hairline">
        {articles.map((a, i) => {
          const content = (
            <>
              <span className="label w-20 shrink-0 pt-1">{formatDate(a.date)}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-lg text-fg transition-colors duration-fast group-hover:text-signal md:text-xl">{a.title}</span>
                <span className="mt-1 block text-sm leading-relaxed text-muted">{a.summary}</span>
              </span>
              <span className="hidden shrink-0 gap-1.5 pt-1 lg:flex">
                {a.tags.slice(0, 2).map((t) => (
                  <span key={t} className="chip">
                    {t}
                  </span>
                ))}
              </span>
              <span
                aria-hidden
                className="shrink-0 pt-1 font-mono text-faint transition-transform duration-base ease-out group-hover:translate-x-1 group-hover:text-signal"
              >
                {a.external ? "↗" : "→"}
              </span>
            </>
          );
          const cls = "group flex items-start gap-6 border-b py-6 hairline";
          return (
            <Reveal as="li" key={a.slug} index={i}>
              {a.external ? (
                <a href={a.href} target="_blank" rel="noopener noreferrer" className={cls}>
                  {content}
                </a>
              ) : (
                <Link to={a.href} className={cls}>
                  {content}
                </Link>
              )}
            </Reveal>
          );
        })}
      </ul>
    </section>
  );
}
