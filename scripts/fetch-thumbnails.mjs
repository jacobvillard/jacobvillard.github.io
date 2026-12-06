// Downloads the highest-resolution thumbnail YouTube has for every project video and
// stores it locally as WebP (public/images/thumbs/<id>.webp, at most 1280px wide).
//
//   node scripts/fetch-thumbnails.mjs
//
// YouTube's default hqdefault.jpg is 480×360 with letterbox bars; maxresdefault (1280×720)
// exists for most HD uploads, sddefault (640×480) for the rest. The list of available
// thumbnails is written to src/content/generated/thumbnails.json, which
// src/components/media/thumbnail.ts reads. Re-running is safe.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const OUT_DIR = "public/images/thumbs";
const MANIFEST = "src/content/generated/thumbnails.json";
const SIZES = ["maxresdefault", "sddefault", "hqdefault"];
/** Videos whose default frame is unusable (e.g. a black fade-in): YouTube also stores maxres1–3, frames from later in the video. */
const FRAME_OVERRIDES = { "wgS8k-1sniw": "maxres1" };

const source = readFileSync("src/content/projects.ts", "utf8");
const ids = [...new Set([...source.matchAll(/type: "youtube", src: "([\w-]{11})"/g)].map((m) => m[1]))];

mkdirSync(OUT_DIR, { recursive: true });
const manifest = {};
for (const id of ids) {
  let saved = false;
  for (const size of FRAME_OVERRIDES[id] ? [FRAME_OVERRIDES[id], ...SIZES] : SIZES) {
    const response = await fetch(`https://i.ytimg.com/vi/${id}/${size}.jpg`);
    if (!response.ok) continue; // maxresdefault 404s when the upload has no HD thumbnail
    const input = Buffer.from(await response.arrayBuffer());
    const image = sharp(input);
    const { width = 0, height = 0 } = await image.metadata();
    // sd/hq thumbnails are 4:3 with black bars around a 16:9 frame: crop them back to 16:9.
    const frameHeight = Math.round((width * 9) / 16);
    const pipeline =
      height > frameHeight ? image.extract({ left: 0, top: Math.round((height - frameHeight) / 2), width, height: frameHeight }) : image;
    const { info } = await pipeline
      .resize({ width: 1280, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(`${OUT_DIR}/${id}.webp`)
      .then((info) => ({ info }));
    manifest[id] = { src: `/images/thumbs/${id}.webp`, width: info.width, height: info.height, source: size };
    console.log(`${id}: ${size} → ${info.width}×${info.height}`);
    saved = true;
    break;
  }
  if (!saved) console.warn(`${id}: no thumbnail available`);
}
writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");
console.log(`Saved ${Object.keys(manifest).length}/${ids.length} thumbnails.`);
