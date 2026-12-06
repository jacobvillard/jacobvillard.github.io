// Converts PNG/JPG images in public/images to WebP (max 1600px wide).
// Originals are kept; components reference the .webp versions.
// Usage: node scripts/optimize-images.mjs [dir]
import { readdir, stat } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const dir = process.argv[2] ?? "public/images";
const files = (await readdir(dir)).filter((f) => /\.(png|jpe?g)$/i.test(f));

for (const file of files) {
  const input = path.join(dir, file);
  const output = input.replace(/\.(png|jpe?g)$/i, ".webp");
  const before = (await stat(input)).size;
  await sharp(input).resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 80 }).toFile(output);
  const after = (await stat(output)).size;
  console.log(`${file.padEnd(28)} ${(before / 1024).toFixed(0).padStart(6)} KB -> ${(after / 1024).toFixed(0).padStart(5)} KB`);
}
