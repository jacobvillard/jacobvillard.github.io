import { Link } from "react-router-dom";
import { skills } from "@/content/skills";
import { resolveEvidence, type EvidenceLink } from "@/content/evidence";
import { Reveal } from "@/components/motion/Reveal";
import { SectionHeader } from "@/components/layout/SectionHeader";
import { GitHubStats } from "@/components/stats/GitHubStats";

const evidenceClass = "font-mono text-[0.7rem] text-faint transition-colors duration-fast hover:text-signal";

function EvidenceAnchor({ link }: { link: EvidenceLink }) {
  if (link.kind === "external") {
    return (
      <a href={link.href} target="_blank" rel="noopener noreferrer" className={evidenceClass}>
        {link.label} ↗
      </a>
    );
  }
  return (
    <Link to={link.to} className={evidenceClass}>
      {link.label} →
    </Link>
  );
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
                  const links = resolveEvidence(item.evidence);
                  return (
                    <li key={item.name} className="flex items-baseline justify-between gap-4 py-2.5">
                      <span className="shrink-0 text-fg">{item.name}</span>
                      {links.length > 0 && (
                        <span className="flex flex-wrap justify-end gap-x-3 gap-y-0.5 text-right">
                          {links.map((link) => (
                            <EvidenceAnchor key={link.label} link={link} />
                          ))}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Reveal>
          ))}
        </div>
        <Reveal className="mt-10">
          <GitHubStats />
        </Reveal>
      </div>
    </section>
  );
}
