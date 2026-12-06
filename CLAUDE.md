# CLAUDE.md

Portfolio site for Jacob Villard (games programmer), live at https://jacobvillard.com on GitHub Pages.
This is **v4.0.0**: a ground-up rebuild. v1, v2 and v3 are kept, working, under `public/siteHist/`.
Design direction is "interactive minimalism": near-black, one green accent (`signal`) plus amber for paths (`path`), Instrument Sans with JetBrains Mono, hairline borders, square corners, and no glow or gradients.
The signature feature is a real A* engine (`src/lib/pathfinding`). It drives the boot loader, every loading state, the hero graph and the pathfinding lab.

## Commands

- `npm run dev`: dev server on port 8080.
- `npm run build`: runs `vite build`, copies `dist/index.html` to `dist/404.html` (SPA fallback) and writes `dist/CNAME`. `postbuild` writes `.nojekyll`.
- `npm test`: Vitest unit tests (`src/**/*.test.ts`).
- `npm run test:e2e`: Playwright. It builds to `.e2e-dist/` and serves it with `vite preview` on 4173. It covers routes, the terminal, archives, reduced motion and mobile.
- `npm run lint`: ESLint. `npx tsc --noEmit -p tsconfig.app.json` runs the type check (strict mode).
- `npx prettier --write <files>`: formatting (`.prettierrc.json`, 140 cols).
- **Deploy**: `.github/workflows/vite-deploy.yml` builds and deploys on every push to `main`. `dist/` is committed, but CI rebuilds it. **Never edit `dist/` by hand, and don't commit local build output.** If you build locally, `git checkout -- dist` afterwards.
- Local Playwright on this machine: `PLAYWRIGHT_BROWSERS_PATH=F:/UnityProjects/Website/_pwbrowsers`. C: is nearly full, so keep caches on F:.

## Architecture

```
index.html                Inline boot screen (#boot) + noscript content; fonts; meta/OG
src/main.tsx              Tiny entry: starts the canvas A* boot loader, then dynamically imports React + App.
                          Dismisses the loader as soon as React has painted. There is no minimum display time.
src/App.tsx               Router (lazy routes), skip link, scroll restoration, header/footer/terminal, legacy /blog/* redirects
src/index.css             Design tokens (RGB-triplet CSS vars), component classes, reveal + hero motion CSS
tailwind.config.ts        Maps tokens → Tailwind colours (ink surface raised line fg muted faint signal path danger),
                          display font sizes, durations (fast/base/slow), easing `out`

src/content/              ALL site copy and data, typed (types.ts). Edit content here, not in components.
  profile.ts              Name, role, current position, links, cvPath
  projects.ts             `projects` (featured, ordered = homepage order) + `archive` (secondary collection)
  caseStudies.tsx         Long-form case study sections per project slug (JSX, with CodeBlock/Figure)
  experience.ts skills.ts education.ts articles.ts
  versions.ts             Portfolio versions: shared by the homepage timeline AND the terminal `verhistory`
  notes/*.tsx             One module per note: `export const meta: NoteMeta` + `export default function Body()`

src/lib/pathfinding/      Pure TS, no DOM. Generic A* (binary heap, lazy deletion), Grid, seeded scenarios, HPA*
src/lib/loader/           AStarLoaderRenderer: canvas renderer replaying a real search (used by boot + <AStarLoader>)
src/components/
  loader/                 <AStarLoader size=sm|md|lg state=loading|error|timeout progress? onRetry?> + withTimeout()
  hero/                   LatticeCanvas (lazy, 2D canvas with hand-written 3D projection, A* over a 3D kNN graph),
                          LatticeFallback (static SVG from the same graph code), lattice/{math3d,graph,LatticeRenderer}
  motion/Reveal.tsx       Scroll reveal (one shared IntersectionObserver). Variants: up fade left mask scale draw-x draw-y
  layout/                 SiteHeader (active-section indicator), SectionHeader, SiteFooter
  media/Media.tsx         Image / lite YouTube facade (no iframe until clicked) / inline diagram
  content/                CodeBlock (+ tiny tokenizer in highlight.ts), Figure, Callout
src/sections/             Homepage sections, in order: Hero Work Experience Skills Education Writing Versions Contact
src/pages/                Home, CaseStudy (/work/:slug), Archive, Note (/notes/:slug), PathfindingLab, NotFound
src/features/terminal/    Simulated shell (see below)
src/features/lab/         Interactive A* vs HPA* playground (timings measured live with performance.now)
src/features/inventory/   Tetris-inventory browser demo, embedded in the tetris-inventory case study
src/hooks/                useReducedMotion, useInView, usePageVisible, useTilt, useDocumentTitle
e2e/                      Playwright specs
scripts/                  optimize-images.mjs (PNG/JPG → WebP), capture-versions.mjs (version screenshots)
public/siteHist/          Archived sites: oldSite/ (v1), index.html (v2.1), v3/ (v3.0.1, see v3/ARCHIVE.md)
public/images, public/files, public/resume.pdf
```

## Routes

| Path | Page |
|---|---|
| `/` | Home |
| `/work/:slug` | CaseStudy (slug from `projects.ts`; unknown slug → 404) |
| `/work/archive` | Archive |
| `/notes/:slug` | Note (slug must be in the `notes` map in `pages/Note.tsx`) |
| `/lab/pathfinding` | PathfindingLab |
| `/blog/*` | Redirects old v3 URLs (map in `App.tsx`) |
| `*` | NotFound |

Pages are code-split. Deep links work on GitHub Pages because `404.html` is a copy of `index.html`. `/siteHist/**` files are static, so they're served directly.

## Conventions

- **Motion**: CSS transitions on transform/opacity/clip-path only. `html.motion-ok` is added in `main.tsx` unless the visitor prefers reduced motion. All reveal CSS is scoped to it, so content is always visible without JS or with reduced motion. Canvas loops pause when off-screen (`useInView`) or when the tab is hidden (`usePageVisible`).
- **Mask reveals clip an inner `.reveal-mask` span, never the observed element.** A fully clipped target has zero intersection area, so the observer would never fire.
- **Loading**: use `<AStarLoader>` for real async work. Never delay to finish an animation. Show `progress` only when it's real. Always provide error/timeout paths (`withTimeout`).
- **Honesty**: every claim must be backed by the user's brief, a public repo or an existing write-up. Code excerpts are copied from the linked source file. Lab metrics are measured, never hard-coded. Planned credentials (`status: "planned"`) are never rendered.
- **Confidentiality**: no internal employer project/product names (e.g. no Light & Wonder product names). The site never says it's a job application.
- Strict TypeScript, no `any`. Pure logic lives in `src/lib`/`*.ts` with unit tests. Components stay presentational.

## Terminal (`src/features/terminal`)

- `commands.ts`: a registry of `CommandDefinition`s. A command is a pure (optionally async) function returning `CommandResult` = `lines` of **segments** (`text` with a tone, `link`, `command`) plus optional `action`s (`navigate`, `open-url`, `clear`, `close`, `theme`).
- Output is rendered as React elements. **Never use `dangerouslySetInnerHTML`**. Links come only from typed segments, and remote URLs are validated (e.g. `fox` only accepts `randomfox.ca`).
- Async commands get an `AbortSignal` (Ctrl+C) and use `fetchJson` (8 s timeout). The terminal shows a `sm` A* loader while they run.
- `terminalController.open(command?)` opens it from anywhere. The backtick key toggles it. It supports Tab/→ autocomplete, ↑/↓ history (sessionStorage) and Esc to close.
- **To add a command**: add a definition (`name`, `summary`, optional `aliases`/`usage`/`async`/`hidden`, `run`) and a test in `commands.test.ts`. `help` lists it automatically.

## How to…

- **Add a featured project**: add an entry to `projects` in `src/content/projects.ts` (array order = homepage order; `slug` must be unique) and its sections in `caseStudies.tsx`. Put images in `public/images` and run `node scripts/optimize-images.mjs` to make WebP versions. To embed a demo, add it to the `demos` map in `pages/CaseStudy.tsx`.
- **Add an archive project**: add to `archive` in `projects.ts` (unique string `id`; optional `note` route).
- **Add a note**: create `src/content/notes/<slug>.tsx` (meta + Body; use plain semantic HTML, since `.prose-v4` styles it), register it in `notes` in `pages/Note.tsx`, and list it in `articles.ts`.
- **Add or complete a credential**: edit `src/content/education.ts`. Switch `status` from `"planned"` to `"completed"` and add `issued`/`href` only after the user confirms completion.
- **Replace the CV**: overwrite `public/resume.pdf` (path set in `profile.cvPath`).
- **Add a reveal animation**: wrap content in `<Reveal variant=… index=…>` (index staggers by 70 ms). New variants belong in `index.css` under `.motion-ok`.
- **Ship a new major portfolio version (v5)**:
  1. Tag the current release.
  2. Build it with `--base /siteHist/v4/` and a matching router `basename`, then copy the output to `public/siteHist/v4/` together with the images, files and resume it needs. Copy `index.html` into each deep-link folder so routes work without the root SPA fallback.
  3. Write an `ARCHIVE.md` in that folder.
  4. In `versions.ts`, add the new entry, move `current: true`, and set the old entry's `href` to the archive path.
  5. Capture the screenshots with `node scripts/capture-versions.mjs`.
  6. Run `npm run test:e2e`; the archive specs check that the old version stays inside `/siteHist`.

## Known items for the owner

- `src/content/projects.ts` → IN4 coursework: the public repo currently has no source files, so the entry makes no specific claims.
- Gobsmacked's project website (roomone.dpdns.org) was unreachable when checked, so it isn't linked.
- The Fallen Vestige YouTrack board is publicly readable and is linked. Remove it if that's not intended.
- `public/resume.pdf` is the previous CV. Replace it when the new one is ready.
