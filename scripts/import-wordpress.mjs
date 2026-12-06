// Imports the technical WordPress posts (jacobvillard.wordpress.com) into the site.
//
//   node --experimental-strip-types scripts/import-wordpress.mjs
//
// For each post it converts the HTML into safe structured blocks with
// src/lib/wordpress/htmlToBlocks.ts (no HTML is kept), downloads every image as
// WebP (max 1400px wide) into public/images/blog/<slug>/, and writes
// src/content/blog/<slug>.json plus a generated index (src/content/blog/index.ts).
// Re-running it is safe: output is overwritten, images already on disk are kept.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { htmlToBlocks } from "../src/lib/wordpress/htmlToBlocks.ts";

const SITE = "jacobvillard.wordpress.com";
const API = `https://public-api.wordpress.com/rest/v1.1/sites/${SITE}/posts/?number=100&fields=slug,title,date,URL,content,categories`;
const MAX_WIDTH = 1400;

/** WordPress slug → site slug and kind. Posts not listed are not imported. */
const IMPORT = {
  "fygp-final-post-and-conlcusion": { slug: "fygp-final-post", kind: "devlog" },
  "fygp-enemy-behaviour": { slug: "fygp-enemy-behaviour", kind: "devlog" },
  "level-design": { slug: "fygp-level-design", kind: "devlog" },
  "an-inventory-system": { slug: "fygp-ui-and-systems", kind: "devlog" },
  "design-of-a-fps-character-controller": { slug: "fygp-player-items-interaction", kind: "devlog" },
  "level-prototyping-day-cycle-and-fixes": { slug: "fygp-level-prototyping", kind: "devlog" },
  "building-a-tetris-style-inventory-system-in-unity-a-journey": { slug: "tetris-inventory-journey", kind: "technical" },
  "an-a-pathfinding-project": { slug: "astar-pathfinding", kind: "technical" },
  "creating-a-portfolio-website": { slug: "portfolio-website-v2", kind: "technical" },
  "procedural-generation-game-poly-racer": { slug: "poly-racer", kind: "technical" },
  "digital-narrative-project": { slug: "digital-narrative", kind: "design" },
};

/** Posts that already exist as (longer) site notes: links to them are rewritten, but they are not imported. */
const EXISTING_NOTES = {
  "developing-an-fps-demo": "fps-demo",
  "an-idea-for-a-version-of-crazy-chess": "crazy-chess",
  "design-of-a-social-media-app-human-data-interaction": "imager",
};

const response = await fetch(API);
if (!response.ok) throw new Error(`WordPress API: ${response.status}`);
const { posts } = await response.json();

/** Links between posts become internal routes. */
function rewriteLink(href) {
  const url = new URL(href);
  if (url.hostname !== SITE) return href;
  const wpSlug = url.pathname.split("/").filter(Boolean).pop() ?? "";
  // Keep #anchors: the converter reuses WordPress's heading ids, so in-page links still land.
  if (IMPORT[wpSlug]) return `/notes/${IMPORT[wpSlug].slug}${url.hash}`;
  if (EXISTING_NOTES[wpSlug]) return `/notes/${EXISTING_NOTES[wpSlug]}${url.hash}`;
  return href;
}

const index = [];
for (const post of posts) {
  const target = IMPORT[post.slug];
  if (!target) continue;

  const imageDir = `public/images/blog/${target.slug}`;
  mkdirSync(imageDir, { recursive: true });
  const downloads = new Map(); // original URL → local path

  // First pass: collect images (synchronous converter), then download them.
  htmlToBlocks(post.content, {
    image: (src) => {
      const url = new URL(src);
      if (url.hostname !== SITE && !url.hostname.endsWith(".wp.com")) return null;
      url.search = "";
      const name =
        url.pathname
          .split("/")
          .pop()
          .replace(/\.[a-z0-9]+$/i, "") + ".webp";
      downloads.set(src, `/images/blog/${target.slug}/${name}`);
      return null;
    },
  });

  const sizes = new Map();
  for (const [src, local] of downloads) {
    const file = `public${local}`;
    if (!existsSync(file)) {
      const original = new URL(src);
      original.search = `?w=${MAX_WIDTH}`;
      const image = await fetch(original);
      if (!image.ok) {
        console.warn(`  skipped image ${src}: ${image.status}`);
        downloads.delete(src);
        continue;
      }
      await sharp(Buffer.from(await image.arrayBuffer()))
        .resize({ width: MAX_WIDTH, withoutEnlargement: true })
        .webp({ quality: 80 })
        .toFile(file);
    }
    const meta = await sharp(file).metadata();
    sizes.set(local, { width: meta.width, height: meta.height });
  }

  const blocks = htmlToBlocks(post.content, { image: (src) => downloads.get(src) ?? null, link: rewriteLink }).map((block) => {
    // Use the real dimensions of the downloaded file (prevents layout shift).
    const fix = (img) => ({ ...img, ...(sizes.get(img.src) ?? {}) });
    if (block.type === "image") return fix(block);
    if (block.type === "gallery") return { ...block, images: block.images.map(fix) };
    return block;
  });

  const title = post.title
    .replace(/&#8217;/g, "’")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
  const text = blocks
    .filter((b) => b.type === "paragraph")
    .flatMap((b) => b.content)
    .map(function flatten(inline) {
      return inline.t === "text" ? inline.v : inline.c ? inline.c.map(flatten).join("") : "";
    })
    .join(" ");
  const words = text.split(/\s+/).filter(Boolean).length;
  const firstParagraph = blocks.find((b) => b.type === "paragraph" && b.content.length > 0);
  const summarySource = firstParagraph
    ? firstParagraph.content
        .map(function flatten(inline) {
          return inline.t === "text" ? inline.v : inline.c ? inline.c.map(flatten).join("") : "";
        })
        .join("")
    : "";
  const summary = summarySource.length > 180 ? summarySource.slice(0, 177).replace(/\s+\S*$/, "") + "…" : summarySource;

  const record = { slug: target.slug, title, date: post.date.slice(0, 10), source: post.URL, blocks };
  writeFileSync(`src/content/blog/${target.slug}.json`, JSON.stringify(record, null, 2) + "\n");
  index.push({
    slug: target.slug,
    title,
    date: record.date,
    source: post.URL,
    kind: target.kind,
    summary,
    minutes: Math.max(1, Math.round(words / 220)),
    images: downloads.size,
  });
  console.log(`${target.slug}: ${blocks.length} blocks, ${downloads.size} images, ${words} words`);
}

index.sort((a, b) => b.date.localeCompare(a.date));
const loaders = index.map((p) => `  ${JSON.stringify(p.slug)}: () => import("./${p.slug}.json").then(asPost),`).join("\n");
writeFileSync(
  "src/content/blog/index.ts",
  `// GENERATED by scripts/import-wordpress.mjs. Do not edit by hand; re-run the script instead.
import type { ImportedPost } from "@/lib/wordpress/blocks";

export interface ImportedPostMeta {
  slug: string;
  title: string;
  date: string;
  source: string;
  kind: "devlog" | "technical" | "design";
  summary: string;
  minutes: number;
  images: number;
}

export const importedPosts: ImportedPostMeta[] = ${JSON.stringify(index, null, 2)};

/**
 * JSON imports widen string literals, so the generated data is cast here. Its shape is
 * checked by src/content/blog/blog.test.ts, which validates every block of every post.
 */
const asPost = (module: { default: unknown }) => module.default as ImportedPost;

/** Lazy loaders: each post's JSON is its own chunk, fetched only when the post is opened. */
export const importedPostLoaders: Record<string, () => Promise<ImportedPost>> = {
${loaders}
};
`,
);
console.log(`Imported ${index.length} posts.`);
