/**
 * Content model for the portfolio. Every section of the site and the terminal
 * read from these typed records, so adding content never means editing layout.
 */

export interface ExternalLink {
  label: string;
  href: string;
  /** Short hint shown next to the link, e.g. "GitHub", "Steam". */
  kind?: "code" | "store" | "video" | "article" | "site" | "doc" | "board";
}

export interface Media {
  /** "diagram" renders a built-in SVG schematic (src = diagram id) where no footage exists yet. */
  type: "image" | "youtube" | "diagram";
  /** Image path under /public, a YouTube video id, or a diagram id. */
  src: string;
  alt: string;
  /** Optional poster image for YouTube embeds (rendered before the iframe loads). */
  poster?: string;
  /** Label for the YouTube play button (default "Play footage"). */
  playLabel?: string;
}

/** Interactive browser showcases that replace the hero media on a case study page. */
export type ShowcaseId = "astar" | "inventory" | "potion";

export interface Project {
  slug: string;
  title: string;
  /** One-line positioning statement. */
  summary: string;
  context: string; // e.g. "University of Salford · Scopeium Studios"
  period: string; // e.g. "Sep 2024 – Apr 2025"
  role: string;
  team?: string;
  stack: string[];
  highlights: string[]; // verifiable bullet points
  /** Homepage card media; also the case study hero unless `showcase` is set. */
  media: Media;
  /** Interactive showcase shown as the case study hero (the media stays available below it). */
  showcase?: ShowcaseId;
  links: ExternalLink[];
  /** True if a full case study page exists at /work/:slug. */
  caseStudy: boolean;
  status?: "released" | "ongoing" | "prototype" | "coursework";
}

export interface ArchiveProject {
  id: string;
  title: string;
  description: string;
  year?: string;
  category: "Unity" | "Unreal" | "Tools" | "Web" | "Design";
  tags: string[];
  media?: Media;
  links: ExternalLink[];
  /** Internal route to a write-up, if one exists. */
  note?: string;
}

export interface Role {
  company: string;
  title: string;
  period: string;
  location?: string;
  type: string;
  summary: string;
  points: string[];
  /** Engineering competencies this role evidences (shown as tags). */
  competencies: string[];
}

/**
 * Where a skill is demonstrated: a project slug ("fallen-vestige"), an internal
 * route ("/#experience", "/notes/portfolio-v4") or an external https URL.
 * Use the object form to override the link text.
 */
export type Evidence = string | { href: string; label: string };

export interface SkillGroup {
  name: string;
  items: { name: string; evidence?: Evidence | Evidence[] }[];
}

export interface Qualification {
  title: string;
  grade: string;
  institution: string;
  period: string;
  detail?: string;
  primary?: boolean;
  /** Individual subject grades (e.g. GCSEs), most relevant first. */
  subjects?: { name: string; grade: string }[];
}

export interface Credential {
  title: string;
  issuer: string;
  year: string;
  detail?: string;
  href?: string;
  /** Only "completed" credentials are rendered publicly. */
  status: "completed" | "planned";
}

export interface PortfolioVersion {
  version: string;
  name: string;
  period: string;
  stack: string[];
  description: string;
  improvements: string[];
  /** Launch URL (archived site) — current version links to "/". */
  href: string;
  screenshot: string;
  current?: boolean;
  /** Terminal command that launches this version. */
  command: string;
}

export interface Article {
  slug: string;
  title: string;
  date: string; // ISO date
  summary: string;
  tags: string[];
  /** Internal route or external URL. */
  href: string;
  external?: boolean;
}
