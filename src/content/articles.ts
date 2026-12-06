import type { Article } from "./types";

/**
 * Writing: case studies (/work/:slug), shorter notes migrated from v3
 * (/notes/:slug) and posts on the external WordPress blog.
 */
export const articles: Article[] = [
  {
    slug: "portfolio-v4",
    title: "Building v4: an A* engine, a 3D lattice and two AI collaborators",
    date: "2026-12-06",
    summary: "How this site was planned, delegated between Claude Code and OpenAI Codex, reviewed and tested.",
    tags: ["TypeScript", "AI-assisted development", "Architecture"],
    href: "/notes/portfolio-v4",
  },
  {
    slug: "fallen-vestige",
    title: "Fallen Vestige: leading programming on a released Steam game",
    date: "2025-07-07",
    summary: "Save-system architecture, a command-pattern inventory, AI state machines and optimising 20M-triangle scenes.",
    tags: ["Unity", "C#", "Case study"],
    href: "/work/fallen-vestige",
  },
  {
    slug: "fygp-final-post",
    title: "Fallen Vestige dev log: final post and conclusion",
    date: "2024-12-03",
    summary: "The closing entry in my Fallen Vestige development log, written during production.",
    tags: ["Unity", "Dev log"],
    href: "/notes/fygp-final-post",
  },
  {
    slug: "accessibility-dissertation",
    title: "Accessibility in game design",
    date: "2025-07-06",
    summary: "My dissertation on how accessibility features change the player experience.",
    tags: ["Research", "Accessibility"],
    href: "/notes/accessibility-dissertation",
  },
  {
    slug: "fps-demo",
    title: "Developing an FPS demo",
    date: "2024-12-02",
    summary: "A rapid stylised FPS prototype: AI agents, events, raycast combat and sound.",
    tags: ["Unity", "C#", "Prototype"],
    href: "/notes/fps-demo",
  },
  {
    slug: "tetris-inventory-wp",
    title: "Building a Tetris-style inventory system in Unity",
    date: "2024-06-18",
    summary: "The original development journal for the grid inventory.",
    tags: ["Unity", "C#"],
    href: "/notes/tetris-inventory-journey",
  },
  {
    slug: "astar-wp",
    title: "An A* pathfinding project",
    date: "2024-06-17",
    summary: "The original write-up of my hierarchical A* coursework.",
    tags: ["Algorithms", "Unity"],
    href: "/notes/astar-pathfinding",
  },
];
