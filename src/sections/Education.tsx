import { completedCredentials, education } from "@/content/education";
import { Reveal } from "@/components/motion/Reveal";
import { SectionHeader } from "@/components/layout/SectionHeader";

export function Education() {
  const [primary, ...rest] = education;
  return (
    <section id="education" aria-labelledby="education-title" className="container py-24 md:py-32">
      <SectionHeader index="04" label="Education & achievements" title={<span id="education-title">Education and achievements.</span>} />

      <div className="grid gap-12 lg:grid-cols-12">
        <Reveal className="relative overflow-hidden border p-8 hairline lg:col-span-7 md:p-10">
          <p className="label">{primary.period}</p>
          <p className="mt-6 text-display-md">{primary.grade}</p>
          <h3 className="mt-2 text-xl font-medium text-fg/90">{primary.title}</h3>
          <p className="mt-1 text-muted">{primary.institution}</p>
          {primary.detail && (
            <ul className="mt-8 flex flex-wrap gap-1.5" aria-label="Relevant modules">
              {primary.detail.split(" · ").map((m) => (
                <li key={m} className="chip">
                  {m}
                </li>
              ))}
            </ul>
          )}
          {/* Decorative: a tiny solved grid in the corner, echoing the loader. */}
          <svg className="absolute right-6 top-6 opacity-60" width="54" height="30" viewBox="0 0 54 30" aria-hidden>
            {Array.from({ length: 18 }, (_, i) => (
              <rect
                key={i}
                x={(i % 6) * 9}
                y={Math.floor(i / 6) * 10}
                width="7"
                height="8"
                fill={[0, 1, 7, 13, 14, 15, 16, 17].includes(i) ? "rgb(var(--path))" : "rgb(var(--line) / 0.08)"}
              />
            ))}
          </svg>
        </Reveal>

        <div className="lg:col-span-5">
          <ul className="divide-y divide-line/10 border-y hairline">
            {rest.map((q, i) => (
              <Reveal as="li" key={q.title} index={i} className="grid grid-cols-[1fr_auto] gap-4 py-5">
                <div>
                  <p className="text-fg">{q.title}</p>
                  {q.institution && <p className="mt-0.5 text-sm text-muted">{q.institution}</p>}
                </div>
                <div className="text-right">
                  <p className="font-mono text-sm text-fg">{q.grade}</p>
                  {q.period && <p className="label mt-1">{q.period}</p>}
                </div>
                {q.subjects && (
                  <dl className="col-span-2 grid grid-cols-1 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
                    {q.subjects.map((s) => (
                      <div key={s.name} className="flex items-baseline justify-between gap-3 border-b border-line/[0.06] pb-1.5">
                        <dt className="text-muted">{s.name}</dt>
                        <dd className="font-mono text-fg">{s.grade}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </Reveal>
            ))}
          </ul>

          <h3 className="label mb-4 mt-12">Certifications & achievements</h3>
          <ul className="space-y-4">
            {completedCredentials.map((c, i) => (
              <Reveal as="li" key={c.title} index={i} className="flex gap-4">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 bg-path" aria-hidden />
                <div>
                  <p className="text-fg">
                    {c.title}
                    {c.href && (
                      <a
                        href={c.href}
                        className="link ml-2 font-mono text-xs"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Verify ${c.title} credential`}
                      >
                        verify ↗
                      </a>
                    )}
                  </p>
                  <p className="text-sm text-muted">
                    {c.issuer} · {c.year}
                    {c.detail ? ` · ${c.detail}` : ""}
                  </p>
                </div>
              </Reveal>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
