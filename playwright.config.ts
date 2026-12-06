import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests run against the production Pages artifact, served by e2e/pages-server.mjs
 * with GitHub Pages' rules (real 404 statuses, folder redirects), so they also cover the
 * archived sites under /siteHist. The build goes to
 * .e2e-dist (git-ignored) to leave the committed dist/ untouched.
 */
const PORT = 4173;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    // The same Pages artifact as `npm run build` (404.html, route entries), served the way GitHub Pages serves it.
    command: `npx vite build --outDir .e2e-dist --emptyOutDir && node scripts/pages-build.mjs .e2e-dist && node e2e/pages-server.mjs .e2e-dist ${PORT}`,
    url: `http://localhost:${PORT}`,
    // Always build fresh: reusing a running preview could test a stale build.
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
