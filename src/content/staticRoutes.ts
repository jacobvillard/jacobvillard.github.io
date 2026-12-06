import { projects } from "./projects";
import { allWriting } from "./writing";

/**
 * Every app route that should answer HTTP 200 when opened directly. GitHub Pages only knows about
 * files, so scripts/pages-build.mjs writes a copy of index.html at each of these paths; anything
 * else gets 404.html (still the SPA, which shows the not-found page) with a real 404 status.
 */
export function staticRoutes(): string[] {
  const routes = [
    "/cv",
    "/notes",
    "/lab/pathfinding",
    "/work/archive",
    ...projects.map((project) => `/work/${project.slug}`),
    ...allWriting().map((entry) => entry.href),
  ];
  return [...new Set(routes)];
}
