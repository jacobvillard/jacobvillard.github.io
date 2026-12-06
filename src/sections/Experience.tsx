import { experience } from "@/content/experience";
import { Reveal } from "@/components/motion/Reveal";
import { SectionHeader } from "@/components/layout/SectionHeader";

/** Stable anchor for a role ("Light & Wonder" → "role-light-wonder"), used by skill evidence links. */
const roleAnchor = (company: string) =>
  "role-" +
  company
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** What QA work evidences for an engineering role — stated plainly, not inflated. */
const transferable = [
  ["Reading systems", "Tracing a defect to its likely cause before reporting it means understanding how the software is put together."],
  [
    "Reproducibility",
    "A useful defect report gives minimal steps, the environment and expected vs actual results: exactly what a developer needs to fix it fast.",
  ],
  ["Regression thinking", "Knowing which areas a change can break is the same skill as writing code that doesn't break them."],
  ["Ownership", "Owning a migration test effort independently, then presenting a technical handover to other teams."],
];

export function Experience() {
  return (
    <section id="experience" aria-labelledby="experience-title" className="container py-24 md:py-32">
      <SectionHeader
        index="02"
        label="Experience"
        title={<span id="experience-title">Industry experience, from both sides of a release.</span>}
        intro="I test production gaming software at Light & Wonder and have built a commercial Unreal plugin as a freelancer, so I see a release from both the developer's side and the tester's."
      />

      <ol className="relative md:ml-[calc(100%/12*2)]">
        {/* Timeline spine draws downwards as the section enters. */}
        <Reveal as="li" variant="draw-y" aria-hidden className="absolute bottom-0 left-[5px] top-2 w-px bg-line/15 [--dur-reveal:1600ms]" />
        {experience.map((role, i) => (
          <li
            key={role.company}
            id={roleAnchor(role.company)}
            className="relative scroll-mt-[calc(var(--header-h)+2rem)] pb-16 pl-10 last:pb-0"
          >
            <Reveal
              variant="fade"
              index={i * 2}
              className="absolute left-0 top-2 h-[11px] w-[11px] border bg-ink"
              style={{ borderColor: i === 0 ? "rgb(var(--signal))" : "rgb(var(--line) / 0.4)" }}
            >
              {i === 0 && <span className="absolute inset-[2px] bg-signal" />}
            </Reveal>
            <div className="grid gap-6 lg:grid-cols-10">
              <div className="lg:col-span-3">
                <Reveal as="p" variant="left" className="label">
                  {role.period}
                </Reveal>
                <Reveal as="h3" variant="left" index={1} className="mt-3 text-2xl">
                  {role.company}
                </Reveal>
                <Reveal as="p" variant="left" index={2} className="mt-1 text-muted">
                  {role.title} <span className="text-faint">· {role.type}</span>
                </Reveal>
              </div>
              <div className="lg:col-span-7">
                <Reveal as="p" index={1} className="text-lg leading-relaxed text-fg/85">
                  {role.summary}
                </Reveal>
                <ul className="mt-6 grid gap-x-8 gap-y-3 text-[0.95rem] leading-relaxed text-muted sm:grid-cols-2">
                  {role.points.map((p, j) => (
                    <Reveal as="li" key={p} index={2 + j} className="relative border-t pt-3 hairline">
                      {p}
                    </Reveal>
                  ))}
                </ul>
                <Reveal index={4} className="mt-6 flex flex-wrap gap-1.5">
                  {role.competencies.map((c) => (
                    <span key={c} className="chip">
                      {c}
                    </span>
                  ))}
                </Reveal>
              </div>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-20 md:ml-[calc(100%/12*2)]">
        <Reveal as="h3" className="label mb-6">
          What testing taught me about engineering
        </Reveal>
        <div className="grid gap-px border hairline bg-line/10 sm:grid-cols-2 lg:grid-cols-4">
          {transferable.map(([title, body], i) => (
            <Reveal key={title} index={i} className="bg-ink p-6">
              <p className="font-medium text-fg">{title}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted">{body}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
