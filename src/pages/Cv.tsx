import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { cv, type CvEntry, type CvLink } from "@/content/cv";
import { emphasis } from "@/content/cvText";
import { profile } from "@/content/profile";
import { Reveal } from "@/components/motion/Reveal";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

/** Renders `**bold**` CV text as React elements (no HTML strings involved). */
function Rich({ text }: { text: string }) {
  return (
    <>
      {emphasis(text).map((run, i) =>
        run.strong ? (
          <strong key={i} className="font-medium text-fg">
            {run.text}
          </strong>
        ) : (
          run.text
        ),
      )}
    </>
  );
}

function Anchor({ link, className = "link" }: { link: CvLink; className?: string }) {
  return link.href.startsWith("/") ? (
    <Link to={link.href} className={className}>
      {link.label}
    </Link>
  ) : (
    <a href={link.href} target="_blank" rel="noopener noreferrer" className={className}>
      {link.label}
    </a>
  );
}

function Section({ title, children, index }: { title: string; children: ReactNode; index: number }) {
  return (
    <Reveal
      as="section"
      index={index}
      variant="fade"
      className="cv-section grid gap-4 border-t py-8 hairline md:grid-cols-[12rem_1fr] md:gap-10"
    >
      <h2 className="label pt-1 text-signal">{title}</h2>
      <div className="min-w-0">{children}</div>
    </Reveal>
  );
}

function Entry({ entry }: { entry: CvEntry }) {
  return (
    <div className="cv-entry [&+&]:mt-8">
      <h3 className="text-lg text-fg">{entry.title}</h3>
      <p className="mt-1 font-mono text-[0.78rem] text-muted">{entry.meta}</p>
      {(entry.links || entry.more) && (
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[0.75rem]">
          {entry.links?.map((link) => (
            <Anchor key={link.href} link={link} />
          ))}
          {entry.more && (
            <span className="cv-screen-only">
              <Anchor link={{ ...entry.more, label: `${entry.more.label} →` }} />
            </span>
          )}
        </p>
      )}
      <ul className="mt-3 space-y-2 text-[0.95rem] leading-relaxed text-muted">
        {entry.bullets.map((bullet) => (
          <li
            key={bullet}
            className="relative pl-5 before:absolute before:left-0 before:top-[0.75em] before:h-px before:w-2.5 before:bg-faint"
          >
            <Rich text={bullet} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The CV as a web page: same content as the PDF, readable on any screen, and printable. */
export default function Cv() {
  useDocumentTitle("CV");
  return (
    <div className="container pb-24 pt-[calc(var(--header-h)+3rem)] md:pt-[calc(var(--header-h)+5rem)]">
      <div className="cv-screen-only flex flex-wrap items-center justify-between gap-4">
        <Link to="/" className="label hover:text-fg">
          ← Home
        </Link>
        <div className="flex flex-wrap gap-2">
          <a href={profile.cvPath} download className="btn btn-primary">
            Download PDF
          </a>
          <button type="button" className="btn" onClick={() => window.print()}>
            Print
          </button>
        </div>
      </div>

      <article id="cv" className="mx-auto mt-10 max-w-[60rem]" aria-labelledby="cv-name">
        <header className="pb-8">
          <h1 id="cv-name" className="text-display-lg">
            <Reveal as="span" variant="mask" className="block">
              {profile.name}
            </Reveal>
          </h1>
          <Reveal as="p" index={1} className="mt-4 font-mono text-[0.85rem] text-signal">
            {cv.headline}
          </Reveal>
          <Reveal as="p" index={2} className="mt-4 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[0.78rem] text-muted">
            <span>{cv.location}</span>
            <a href={`mailto:${profile.email}`} className="link">
              {profile.email}
            </a>
            {cv.links.map((link) => (
              <Anchor key={link.href} link={link} />
            ))}
          </Reveal>
        </header>

        <Section title="Summary" index={0}>
          <p className="leading-relaxed text-fg/85">{cv.summary}</p>
        </Section>

        <Section title="Experience" index={1}>
          {cv.experience.map((entry) => (
            <Entry key={entry.title} entry={entry} />
          ))}
        </Section>

        <Section title="Projects" index={2}>
          {cv.projects.map((entry) => (
            <Entry key={entry.title} entry={entry} />
          ))}
        </Section>

        <Section title="Technical skills" index={3}>
          <dl className="grid gap-x-6 gap-y-3 text-[0.95rem] sm:grid-cols-[11rem_1fr]">
            {cv.skills.map((group) => (
              <div key={group.name} className="contents">
                <dt className="font-mono text-[0.78rem] text-fg sm:pt-0.5">{group.name}</dt>
                <dd className="text-muted">{group.items}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section title="Certifications" index={4}>
          <ul className="space-y-3 text-[0.95rem]">
            {cv.certifications.map((cert) => (
              <li key={cert.title}>
                <span className="text-fg">{cert.title}</span>
                <span className="text-muted"> — {cert.detail}</span>
                {cert.href && (
                  <a href={cert.href} target="_blank" rel="noopener noreferrer" className="link ml-2 font-mono text-[0.72rem]">
                    verify ↗
                  </a>
                )}
                {cert.sub && (
                  <ul className="mt-1.5 space-y-1 pl-5 text-muted">
                    {cert.sub.map((line) => (
                      <li key={line}>
                        <Rich text={line} />
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Education" index={5}>
          <ul className="space-y-4 text-[0.95rem]">
            {cv.education.map((item) => (
              <li key={item.title}>
                <p className="text-fg">{item.title}</p>
                <p className="mt-0.5 font-mono text-[0.75rem] text-muted">{item.meta}</p>
                {item.detail && <p className="mt-2 leading-relaxed text-muted">{item.detail}</p>}
              </li>
            ))}
          </ul>
        </Section>
      </article>
    </div>
  );
}
