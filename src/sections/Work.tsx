import { Link } from "react-router-dom";
import { projects } from "@/content/projects";
import type { Project } from "@/content/types";
import { Reveal } from "@/components/motion/Reveal";
import { SectionHeader } from "@/components/layout/SectionHeader";
import { Media } from "@/components/media/Media";
import { useTilt } from "@/hooks/useTilt";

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
    <article className="group grid items-center gap-8 border-t py-12 hairline md:grid-cols-12 md:gap-12 md:py-16">
      <Reveal variant="scale" className={`md:col-span-7 ${flip ? "md:order-2" : ""}`}>
        <div className="tilt" {...tilt}>
          <Media media={project.media} className="border hairline" priority={index === 0} />
        </div>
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
            <li key={h} className="relative pl-5 before:absolute before:left-0 before:top-[0.75em] before:h-px before:w-2.5 before:bg-faint">
              {h}
            </li>
          ))}
        </Reveal>
        <Reveal index={5} className="mt-6 flex flex-wrap gap-1.5">
          {project.stack.map((s) => (
            <span key={s} className="chip">{s}</span>
          ))}
        </Reveal>
        <Reveal index={6} className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link to={`/work/${project.slug}`} className="btn btn-primary">
            Read the case study <span className="arrow" aria-hidden>→</span>
          </Link>
          {project.links.slice(0, 2).map((l) => (
            <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className="link font-mono text-[0.78rem]">
              {l.label} ↗
            </a>
          ))}
        </Reveal>
      </div>
    </article>
  );
}

export function Work() {
  return (
    <section id="work" aria-labelledby="work-title" className="container py-24 md:py-32">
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
      <Reveal className="mt-10 flex justify-end">
        <Link to="/work/archive" className="link font-mono text-[0.8rem]">
          More work: prototypes, tools and older projects →
        </Link>
      </Reveal>
    </section>
  );
}
