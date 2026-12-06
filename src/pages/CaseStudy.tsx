import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getProject, projects } from "@/content/projects";
import { caseStudies, type CaseSection } from "@/content/caseStudies";
import { Media } from "@/components/media/Media";
import { Reveal } from "@/components/motion/Reveal";
import { AStarLoader } from "@/components/loader/AStarLoader";
import { ShowcaseFrame } from "@/components/showcase/ShowcaseFrame";
import { showcases } from "@/content/showcases";
import type { ShowcaseId } from "@/content/types";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { own } from "@/lib/own";
import NotFound from "./NotFound";

/** Interactive showcases, one chunk each: only the case study that shows one downloads it. */
const showcaseComponents: Record<ShowcaseId, ReturnType<typeof lazy>> = {
  astar: lazy(() => import("@/components/showcase/AstarShowcase")),
  inventory: lazy(() => import("@/features/inventory/InventoryDemo")),
  potion: lazy(() => import("@/features/potion/PotionShowcase")),
};

const NO_SECTIONS: CaseSection[] = [];

/** Highlights the table-of-contents entry for the section being read. */
function useActiveHeading(ids: string[]) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)), {
      rootMargin: "-30% 0px -65% 0px",
    });
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [ids]);
  return active;
}

/**
 * Route entry. Keyed by slug so moving between case studies remounts the page:
 * otherwise a playing video, the active TOC entry etc. would carry over.
 */
export default function CaseStudyRoute() {
  const { slug = "" } = useParams();
  return <CaseStudy key={slug} slug={slug} />;
}

function CaseStudy({ slug }: { slug: string }) {
  const project = getProject(slug);
  const sections = own(caseStudies, slug) ?? NO_SECTIONS;
  const sectionIds = useMemo(() => sections.map((s) => s.id), [sections]);
  const active = useActiveHeading(sectionIds);
  useDocumentTitle(project?.title ?? "Not found");

  if (!project) return <NotFound />;

  const index = projects.indexOf(project);
  const next = projects[(index + 1) % projects.length];
  const Showcase = project.showcase ? showcaseComponents[project.showcase] : undefined;

  return (
    <article className="pt-[var(--header-h)]">
      <header className="container pb-12 pt-12 md:pt-20">
        <Reveal variant="fade">
          <Link to="/#work" className="label hover:text-fg">
            ← Selected work
          </Link>
        </Reveal>
        <div className="mt-10 grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <Reveal as="p" variant="fade" className="label">
              <span className="text-signal">Case study {String(index + 1).padStart(2, "0")}</span> / {project.context}
            </Reveal>
            <h1 className="mt-5 text-display-xl">
              <Reveal as="span" variant="mask" className="block">
                {project.title}
              </Reveal>
            </h1>
            <Reveal as="p" index={2} className="mt-6 max-w-[44rem] text-xl leading-relaxed text-fg/80">
              {project.summary}
            </Reveal>
          </div>
          <Reveal as="dl" index={3} className="grid content-end gap-x-6 gap-y-4 text-sm sm:grid-cols-2 lg:col-span-4 lg:grid-cols-1">
            {[
              ["Role", project.role + (project.team ? ` · ${project.team}` : "")],
              ["Period", project.period],
              ["Stack", project.stack.join(" · ")],
            ].map(([k, v]) => (
              <div key={k} className="border-t pt-3 hairline">
                <dt className="label">{k}</dt>
                <dd className="mt-1 text-fg">{v}</dd>
              </div>
            ))}
            <div className="border-t pt-3 hairline">
              <dt className="label">Links</dt>
              <dd className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                {project.links.map((l) =>
                  l.href.startsWith("/") ? (
                    <Link key={l.href} to={l.href} className="link">
                      {l.label} →
                    </Link>
                  ) : (
                    <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className="link">
                      {l.label} ↗
                    </a>
                  ),
                )}
              </dd>
            </div>
          </Reveal>
        </div>
      </header>

      <Reveal variant="scale" className="container">
        {Showcase && project.showcase ? (
          <ShowcaseFrame info={showcases[project.showcase]} footage={project.media}>
            <Suspense
              fallback={
                <div className="grid min-h-[24rem] place-items-center">
                  <AStarLoader size="md" label="Loading showcase" />
                </div>
              }
            >
              <Showcase />
            </Suspense>
          </ShowcaseFrame>
        ) : (
          <Media media={project.media} className="border hairline" priority />
        )}
      </Reveal>

      <div className="container grid gap-12 py-20 lg:grid-cols-12">
        <nav aria-label="On this page" className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-[calc(var(--header-h)+2rem)]">
            <p className="label mb-4">On this page</p>
            <ol className="space-y-2 border-l hairline">
              {sections.map((s) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    className={`-ml-px block border-l py-0.5 pl-4 text-sm transition-colors duration-fast ${
                      active === s.id ? "border-signal text-fg" : "border-transparent text-muted hover:text-fg"
                    }`}
                  >
                    {s.title}
                  </a>
                </li>
              ))}
            </ol>
            <div className="mt-8 border-t pt-6 hairline">
              <p className="label mb-3">Highlights</p>
              <ul className="space-y-2 text-sm text-muted">
                {project.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </div>
          </div>
        </nav>

        <div className="prose-v4 lg:col-span-8 lg:col-start-5">
          {sections.map((s) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`}>
              <h2 id={`${s.id}-h`}>{s.title}</h2>
              {s.body}
            </section>
          ))}
        </div>
      </div>

      <Link to={`/work/${next.slug}`} className="group block border-t hairline">
        <div className="container flex items-end justify-between gap-6 py-16">
          <div>
            <p className="label">Next case study</p>
            <p className="mt-3 text-display-lg transition-colors duration-base group-hover:text-signal">{next.title}</p>
          </div>
          <span
            aria-hidden
            className="mb-3 font-mono text-2xl text-faint transition-transform duration-base ease-out group-hover:translate-x-2 group-hover:text-signal"
          >
            →
          </span>
        </div>
      </Link>
    </article>
  );
}
