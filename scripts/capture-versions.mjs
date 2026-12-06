// Captures homepage screenshots of archived portfolio versions for the
// version-history timeline. Requires a running server (npm run preview or dev).
// Usage: node scripts/capture-versions.mjs http://localhost:8080 [v1 v2 v3 v4]
import { chromium } from "@playwright/test";
import sharp from "sharp";

const base = process.argv[2] ?? "http://localhost:8080";
const targets = {
  v1: "/siteHist/oldSite/index.html",
  v2: "/siteHist/index.html",
  v3: "/siteHist/v3/",
  v4: "/",
};
const wanted = process.argv.slice(3).length ? process.argv.slice(3) : Object.keys(targets);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
for (const key of wanted) {
  await page.goto(base + targets[key], { waitUntil: "networkidle" });
  // Let the v3 typewriter and the v4 hero search settle before capturing.
  await page.waitForTimeout({ v3: 3500, v4: 6000 }[key] ?? 1500);
  const png = await page.screenshot({ type: "png" });
  await sharp(png).resize({ width: 1200 }).webp({ quality: 78 }).toFile(`public/images/versions/${key}.webp`);
  console.log(`captured ${key}`);
}
await browser.close();
