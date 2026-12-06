import { Link } from "react-router-dom";
import { skills } from "@/content/skills";
import { projects } from "@/content/projects";
import { Reveal } from "@/components/motion/Reveal";
import { SectionHeader } from "@/components/layout/SectionHeader";

/** Resolves a skill's evidence to a route + readable label. */
function evidenceLink(evidence?: string): { to: string; label: string } | null {
  if (!evidence) return null;
  if (evidence.startsWith("/")) {
    const label = evidence.includes("lab") ? "Pathfinding lab" : evidence.includes("portfolio-v4") ? "This site" : evidence;
    return { to: evidence, label };
  }
  const project = projects.find((p) => p.slug === evidence);
  return project ? { to: `/work/${project.slug}`, label: project.title } : null;
}

export function Skills() {
  return (
    <section id="skills" aria-labelledby="skills-title" className="border-y bg-surface/40 py-24 hairline md:py-32">
      <div className="container">
        <SectionHeader
          index="03"
          label="Skills"
          title={<span id="skills-title">Skills, each linked to where I've used them.</span>}
          intro="No percentage bars. Where a skill is linked, it opens the project or page that demonstrates it."
        />
        <div className="grid gap-px border hairline bg-line/10 md:grid-cols-2 lg:grid-cols-3">
          {skills.map((group, g) => (
            <Reveal key={group.name} index={g} className="bg-ink p-6 md:p-8">
              <h3 className="label mb-5 flex items-center justify-between">
                {group.name}
                <span className="text-faint">{String(group.items.length).padStart(2, "0")}</span>
              </h3>
              <ul className="divide-y divide-line/10">
                {group.items.map((item) => {
                  const ev = evidenceLink(item.evidence);
                  return (
                    <li key={item.name} className="flex items-baseline justify-between gap-4 py-2.5">
                      <span className="text-fg">{item.name}</span>
                      {ev && (
                        <Link to={ev.to} className="shrink-0 truncate font-mono text-[0.7rem] text-faint transition-colors duration-fast hover:text-signal" title={`Evidence: ${ev.label}`}>
                          {ev.label} →
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
