import { Link } from "react-router-dom";
import { archive, projects } from "@/content/projects";
import type { Project } from "@/content/types";
import { Reveal } from "@/components/motion/Reveal";
import { SectionHeader } from "@/components/layout/SectionHeader";
import { Media } from "@/components/media/Media";
import { mediaThumbnail } from "@/components/media/thumbnail";
import { useTilt } from "@/hooks/useTilt";
import { CardShowcase } from "@/components/showcase/CardShowcase";
import { YouTrackStats } from "@/components/stats/YouTrackStats";

const statusLabel: Record<NonNullable<Project["status"]>, string> = {
  released: "Released",
  ongoing: "In development",
  prototype: "Prototype",
  coursework: "Coursework",
};

function ProjectRow({ project, index }: { project: Project; index: number }) {
  const tilt = useTilt(2.5);
  const flip = index % 2 === 1;
  return (
    <article
      className={`group grid gap-8 border-t py-12 hairline md:grid-cols-12 md:gap-12 md:py-16 ${project.showcase ? "items-start" : "items-center"}`}
    >
      <Reveal variant="scale" className={`md:col-span-7 ${flip ? "md:order-2" : ""}`}>
        {project.showcase ? (
          // Playable in place; no tilt, so dragging and drawing stay precise.
          <CardShowcase project={project} id={project.showcase} />
        ) : (
          <div className="tilt" {...tilt}>
            <Media media={project.media} className="border hairline" priority={index === 0} />
          </div>
        )}
        {project.slug === "fallen-vestige" && <YouTrackStats className="mt-6" />}
      </Reveal>

      <div className={`md:col-span-5 ${flip ? "md:order-1" : ""}`}>
        <Reveal as="div" variant="fade" className="label mb-5 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-signal">{String(index + 1).padStart(2, "0")}</span>
          <span>{project.period}</span>
          {project.status && (
            <>
              <span className="text-faint">/</span>
              <span className={project.status === "released" ? "text-path" : ""}>{statusLabel[project.status]}</span>
            </>
          )}
        </Reveal>
        <Reveal as="h3" index={1} className="text-display-md">
          <Link to={`/work/${project.slug}`} className="transition-colors duration-fast hover:text-signal">
            {project.title}
          </Link>
        </Reveal>
        <Reveal as="p" index={2} className="mt-2 font-mono text-[0.78rem] text-muted">
          {project.role}
          {project.team ? ` · ${project.team}` : ""} · {project.context}
        </Reveal>
        <Reveal as="p" index={3} className="mt-5 leading-relaxed text-fg/80">
          {project.summary}
        </Reveal>
        <Reveal as="ul" index={4} className="mt-5 space-y-2 text-[0.93rem] leading-relaxed text-muted">
          {project.highlights.slice(0, 3).map((h) => (
            <li
              key={h}
              className="relative pl-5 before:absolute before:left-0 before:top-[0.75em] before:h-px before:w-2.5 before:bg-faint"
            >
              {h}
            </li>
          ))}
        </Reveal>
        <Reveal index={5} className="mt-6 flex flex-wrap gap-1.5">
          {project.stack.map((s) => (
            <span key={s} className="chip">
              {s}
            </span>
          ))}
        </Reveal>
        <Reveal index={6} className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link to={`/work/${project.slug}`} className="btn btn-primary">
            Read the case study{" "}
            <span className="arrow" aria-hidden>
              →
            </span>
          </Link>
          {project.links.map((l) =>
            l.href.startsWith("/") ? (
              <Link key={l.href} to={l.href} className="link font-mono text-[0.78rem]">
                {l.label} →
              </Link>
            ) : (
              <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className="link font-mono text-[0.78rem]">
                {l.label} ↗
              </a>
            ),
          )}
        </Reveal>
        {project.showcase && (
          // The card holds the playable demo, so the original footage (or diagram) sits here, beside it.
          <Reveal index={7} variant="fade" className="mt-10">
            <p className="label mb-3">
              {project.media.type === "youtube" ? "Original Unity footage" : "How the game's pipeline fits together"}
            </p>
            <Media media={project.media} className="border hairline" />
          </Reveal>
        )}
      </div>
    </article>
  );
}

/** Archive entries previewed on the homepage, chosen for range: networking, gameplay, tools and design. */
// Picked for variety and because each has an HD (1280px) thumbnail.
const PREVIEW_IDS = ["in4-coursework", "fps-demo", "editor-utils", "eos-networking", "poly-racer", "accessibility-dissertation"];

function MoreWork() {
  const preview = PREVIEW_IDS.map((id) => archive.find((item) => item.id === id)).filter((item) => item !== undefined);
  return (
    <div className="mt-20">
      <Reveal className="flex flex-wrap items-end justify-between gap-6 border-b pb-6 hairline">
        <div>
          <p className="label">More work</p>
          <h3 className="mt-3 text-display-md">Prototypes, tools and earlier projects.</h3>
        </div>
        <Link to="/work/archive" className="btn">
          Browse all {archive.length} projects{" "}
          <span className="arrow" aria-hidden>
            →
          </span>
        </Link>
      </Reveal>
      <ul className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {preview.map((item, i) => {
          const thumb = mediaThumbnail(item.media);
          return (
            <Reveal as="li" key={item.id} index={i % 3}>
              <Link to={`/work/archive#${item.id}`} className="group block">
                <div className="aspect-video overflow-hidden border bg-surface hairline">
                  {thumb && (
                    <img
                      src={thumb}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover opacity-80 transition-[transform,opacity] duration-slow ease-out group-hover:scale-[1.03] group-hover:opacity-100"
                    />
                  )}
                </div>
                <div className="mt-4 flex items-baseline justify-between gap-3">
                  <p className="text-lg text-fg transition-colors duration-fast group-hover:text-signal">{item.title}</p>
                  <span className="label shrink-0">
                    {item.category}
                    {item.year ? ` · ${item.year}` : ""}
                  </span>
                </div>
                <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">{item.description}</p>
              </Link>
            </Reveal>
          );
        })}
      </ul>
    </div>
  );
}

export function Work() {
  return (
    <section id="work" aria-labelledby="work-title" className="container pb-0 pt-24 md:pt-32">
      <SectionHeader
        index="01"
        label="Selected work"
        title={<span id="work-title">Systems I've designed, built and shipped.</span>}
        intro="Five projects, strongest first. Each links to a case study covering the architecture, the trade-offs and what I'd do differently."
      />
      <div className="border-b hairline">
        {projects.map((p, i) => (
          <ProjectRow key={p.slug} project={p} index={i} />
        ))}
      </div>
      <MoreWork />
    </section>
  );
}
