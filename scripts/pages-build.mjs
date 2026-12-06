/**
 * Finishes a Vite build for GitHub Pages (run by `npm run build`; cross-platform, unlike cp/echo).
 *
 *   node scripts/pages-build.mjs [outDir=dist]
 *
 * - 404.html: a copy of index.html. Pages serves it, with status 404, for any unknown path, and the
 *   SPA then shows its not-found page (or redirects old /blog URLs).
 * - A copy of index.html at every route in src/content/staticRoutes.ts, so direct links to real
 *   pages answer 200. Pages redirects /cv to /cv/ and serves cv/index.html.
 * - CNAME (custom domain) and .nojekyll (serve files as-is).
 */
import fs from "node:fs";
import path from "node:path";
import { createServer } from "vite";

const outDir = path.resolve(process.argv[2] ?? "dist");
const indexHtml = path.join(outDir, "index.html");
if (!fs.existsSync(indexHtml)) throw new Error(`${indexHtml} not found: run vite build first.`);

fs.copyFileSync(indexHtml, path.join(outDir, "404.html"));
fs.writeFileSync(path.join(outDir, "CNAME"), "jacobvillard.com\n");
fs.writeFileSync(path.join(outDir, ".nojekyll"), "");

// Load the typed route list through Vite, so the @/ alias and JSON imports resolve as in the app.
const vite = await createServer({
  server: { middlewareMode: true },
  appType: "custom",
  logLevel: "error",
  optimizeDeps: { noDiscovery: true },
});
let written = 0;
try {
  const { staticRoutes } = await vite.ssrLoadModule("/src/content/staticRoutes.ts");
  for (const route of staticRoutes()) {
    const dir = path.join(outDir, ...route.split("/").filter(Boolean));
    if (!dir.startsWith(outDir + path.sep)) throw new Error(`Route escapes the output folder: ${route}`);
    const target = path.join(dir, "index.html");
    if (fs.existsSync(target)) throw new Error(`Route ${route} would overwrite ${target}.`);
    fs.mkdirSync(dir, { recursive: true });
    fs.copyFileSync(indexHtml, target);
    written++;
  }
} finally {
  await vite.close();
}
console.log(`pages-build: 404.html, CNAME, .nojekyll and ${written} route entries in ${path.relative(process.cwd(), outDir) || "."}`);
