import type { PortfolioVersion } from "./types";

/**
 * Portfolio history: shared by the homepage timeline and the terminal's
 * `verhistory` command. To ship a new major version: archive the current
 * build under /public/siteHist/vN/ (see CLAUDE.md), add an entry here, move
 * `current: true`, and add a screenshot under /public/images/versions/.
 */
export const versions: PortfolioVersion[] = [
  {
    version: "1.0.0",
    name: "The first portfolio",
    period: "2024",
    stack: ["HTML", "CSS", "JavaScript"],
    description: "A multi-page static site with a video gallery and a playable Reverse Pong game on the homepage.",
    improvements: ["First public portfolio", "Canvas mini-game", "Video gallery"],
    href: "/siteHist/oldSite/index.html",
    screenshot: "/images/versions/v1.webp",
    command: "v1_0_0",
  },
  {
    version: "2.1.0",
    name: "Single-page portfolio",
    period: "Nov 2024 — Jul 2025",
    stack: ["HTML", "CSS", "JavaScript"],
    description: "A single page with tabbed sections and the first command-line interface, the seed of today's terminal.",
    improvements: ["Tabbed project, career and skills sections", "First CLI with 13 commands", "Embedded project videos"],
    href: "/siteHist/index.html",
    screenshot: "/images/versions/v2.webp",
    command: "v2_1_0",
  },
  {
    version: "3.0.1",
    name: "React rebuild",
    period: "Jul 2025 — Dec 2026",
    stack: ["React", "TypeScript", "Vite", "Tailwind CSS"],
    description: "A component-based rebuild with a floating interactive terminal, filterable projects and project write-ups.",
    improvements: ["Component architecture", "Interactive terminal", "Client-side routing", "Contact form"],
    href: "/siteHist/v3/",
    screenshot: "/images/versions/v3.webp",
    command: "v3_0_1",
  },
  {
    version: "4.0.0",
    name: "Interactive minimalism",
    period: "Dec 2026 — Present",
    stack: ["React", "TypeScript", "Canvas 2D", "Vitest", "Playwright"],
    description: "A ground-up redesign: an A* engine drives the loader and a playable pathfinding lab, alongside detailed case studies and a rebuilt terminal.",
    improvements: ["A* loader & pathfinding lab", "Projected 3D graph hero", "Case studies", "Typed content layer", "Automated tests"],
    href: "/",
    screenshot: "/images/versions/v4.webp",
    current: true,
    command: "v4_0_0",
  },
];

export const currentVersion = versions.find((v) => v.current)!;
