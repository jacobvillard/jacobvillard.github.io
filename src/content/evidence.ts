import { projects } from "./projects";
import type { Evidence } from "./types";

/** A resolved evidence link: an internal route (`to`) or an external URL (`href`). */
export type EvidenceLink = { kind: "route"; to: string; label: string } | { kind: "external"; href: string; label: string };

/** Readable labels for internal routes used as evidence without an explicit label. */
const ROUTE_LABELS: Record<string, string> = {
  "/lab/pathfinding": "Pathfinding lab",
  "/notes/portfolio-v4": "This site",
};

function resolveOne(evidence: Evidence): EvidenceLink | null {
  const href = typeof evidence === "string" ? evidence : evidence.href;
  const explicitLabel = typeof evidence === "string" ? undefined : evidence.label;

  if (href.startsWith("https://")) {
    return { kind: "external", href, label: explicitLabel ?? new URL(href).hostname };
  }
  if (href.startsWith("/")) {
    return { kind: "route", to: href, label: explicitLabel ?? ROUTE_LABELS[href] ?? href };
  }
  const project = projects.find((p) => p.slug === href);
  return project ? { kind: "route", to: `/work/${project.slug}`, label: explicitLabel ?? project.title } : null;
}

/**
 * Resolves a skill's evidence (one or many) to links. Unknown project slugs
 * and non-https URLs are dropped rather than rendered as broken links.
 */
export function resolveEvidence(evidence: Evidence | Evidence[] | undefined): EvidenceLink[] {
  if (evidence === undefined) return [];
  const list = Array.isArray(evidence) ? evidence : [evidence];
  return list.map(resolveOne).filter((link): link is EvidenceLink => link !== null);
}
