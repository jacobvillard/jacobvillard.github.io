# jacobvillard.com

Portfolio of **Jacob Villard**, games programmer (Unity & C#). Live at **[jacobvillard.com](https://jacobvillard.com/)**.

![The v4 homepage](public/images/versions/v4.webp)

Version 4 is a ground-up rebuild. Its centrepiece is a real A\* pathfinding engine written in TypeScript for this site, which drives
the loading screen, every loading indicator, the 3D hero graph and an interactive pathfinding lab.

## What's in it

- **A\* everywhere.** A generic A\* (binary heap) and hierarchical A\* (HPA\*) in `src/lib/pathfinding`, pure and unit-tested. The boot
  loader replays a genuine search rather than a canned animation, and loading states never wait for an animation to finish.
- **Pathfinding lab** (`/lab/pathfinding`). Draw walls, drag the start and goal, and compare flat A\* with hierarchical A\*. Timings are
  measured live in the visitor's browser, batched to get past the browser's coarse timer. New maps alternate between layouts built to
  favour each algorithm.
- **Playable project showcases.** Browser versions derived from the original Unity C# source, each linking the files it came from and
  listing what differs:
  - Hierarchical A\* viewer with the original 10×10 clusters.
  - The Tetris-style inventory with the original 19 items, rotation and drag-and-drop.
  - Potion brewing with all 42 recipes extracted from the game's data and a canvas liquid simulation.
- **Case studies** for each featured project, with code excerpts copied from the public repos and linked to their source files.
- **Interactive terminal.** Press <kbd>`</kbd> anywhere. A simulated shell with history, autocomplete and commands such as `projects`,
  `skills`, `stats`, `verhistory` and `run astar`. Output is rendered as typed React segments, never as raw HTML.
- **Writing.** Technical posts and Fallen Vestige dev logs imported from WordPress into safe, typed content blocks.
- **Web CV** (`/cv`) with a print stylesheet and the PDF download.
- **Portfolio history.** Every earlier version stays online and working under `/siteHist`.

## Built with

React 18, TypeScript (strict), Vite, Tailwind CSS and React Router, tested with Vitest and Playwright. The 3D hero is a hand-written
projection on a 2D canvas, with no WebGL library. Animations respect `prefers-reduced-motion`, and canvas loops pause off-screen or in
background tabs.

## Running it locally

```sh
npm install
npm run dev        # http://localhost:8080
npm test           # unit tests
npm run test:e2e   # Playwright: builds the site and tests it on desktop and mobile
npm run lint
npm run build      # production build in dist/, with the GitHub Pages SPA fallback
```

Every push to `main` is built and deployed to GitHub Pages by `.github/workflows/vite-deploy.yml`.

## Project layout

| Path | Contents |
|---|---|
| `src/content/` | All copy and data (projects, experience, skills, CV, notes), typed. Edit content here. |
| `src/lib/pathfinding/` | The A\* and HPA\* engine and seeded map generation. No DOM. |
| `src/features/` | The terminal, the pathfinding lab and the inventory and potion showcases. |
| `src/sections/`, `src/pages/` | Homepage sections and routed pages (lazy-loaded). |
| `public/siteHist/` | The archived earlier versions. |
| `scripts/` | Content tooling: image optimisation, the WordPress import, stats and thumbnail snapshots. |

`CLAUDE.md` documents the architecture and conventions in more depth, with how-tos for adding projects, notes, credentials and future
versions.

## Versions

| Version | Built with | Archive |
|---|---|---|
| v1.0.0 | HTML, CSS & JavaScript | [/siteHist/oldSite/](https://jacobvillard.com/siteHist/oldSite/index.html) |
| v2.1.0 | HTML, CSS & JavaScript | [/siteHist/index.html](https://jacobvillard.com/siteHist/index.html) |
| v3.0.1 | React, TypeScript & Vite | [/siteHist/v3/](https://jacobvillard.com/siteHist/v3/) |
| v4 | React, TypeScript, Vite & a custom A\* engine | [jacobvillard.com](https://jacobvillard.com/) |

## Built with AI assistance

v4 was developed with Claude Code as lead engineer and OpenAI Codex for delegated implementation tasks, with every change reviewed and
tested before it was kept. The site's note *How v4 was built* describes the workflow.
