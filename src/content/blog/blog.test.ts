import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Block, Inline } from "@/lib/wordpress/blocks";
import { importedPostLoaders, importedPosts } from "./index";

/** Runtime check that backs the cast in the generated loaders: every block and inline is a known, safe shape. */
function checkInline(inline: Inline, where: string): void {
  switch (inline.t) {
    case "text":
    case "code":
      expect(typeof inline.v, where).toBe("string");
      return;
    case "br":
      return;
    case "strong":
    case "em":
      inline.c.forEach((child) => checkInline(child, where));
      return;
    case "link":
      expect(inline.href, where).toMatch(/^(https?:\/\/|mailto:|\/notes\/)/);
      inline.c.forEach((child) => checkInline(child, where));
      return;
    default:
      throw new Error(`${where}: unknown inline ${JSON.stringify(inline)}`);
  }
}

const localImage = (src: string, where: string) => {
  expect(src, where).toMatch(/^\/images\/blog\/[\w-]+\/[^/]+\.webp$/);
  expect(existsSync(`public${src}`), `${where}: missing ${src}`).toBe(true);
};

function checkBlock(block: Block, where: string): void {
  switch (block.type) {
    case "heading":
      expect([2, 3, 4], where).toContain(block.level);
      block.content.forEach((i) => checkInline(i, where));
      return;
    case "paragraph":
    case "quote":
      block.content.forEach((i) => checkInline(i, where));
      return;
    case "list":
      block.items.flat().forEach((i) => checkInline(i, where));
      return;
    case "image":
      localImage(block.src, where);
      block.caption?.forEach((i) => checkInline(i, where));
      return;
    case "gallery":
      block.images.forEach((image) => localImage(image.src, where));
      return;
    case "youtube":
      expect(block.id, where).toMatch(/^[\w-]{11}$/);
      return;
    case "file":
      expect(block.href, where).toMatch(/^https:\/\//);
      return;
    default:
      throw new Error(`${where}: unknown block ${JSON.stringify(block)}`);
  }
}

describe("imported WordPress posts", () => {
  it("has a loader for every post and unique slugs", () => {
    expect(new Set(importedPosts.map((p) => p.slug)).size).toBe(importedPosts.length);
    for (const post of importedPosts) expect(importedPostLoaders[post.slug], post.slug).toBeTypeOf("function");
  });

  it("every post contains only known, safe blocks and local images that exist", async () => {
    for (const meta of importedPosts) {
      const post = await importedPostLoaders[meta.slug]();
      expect(post.slug).toBe(meta.slug);
      expect(post.source).toMatch(/^https:\/\/jacobvillard\.wordpress\.com\//);
      expect(post.blocks.length).toBeGreaterThan(0);
      post.blocks.forEach((block, i) => checkBlock(block, `${meta.slug}[${i}]`));
    }
  });

  it("internal links point at notes that exist", async () => {
    const known = new Set([...importedPosts.map((p) => p.slug), "fps-demo", "crazy-chess", "imager"]);
    const links: string[] = [];
    const collect = (inline: Inline) => {
      if (inline.t === "link" && inline.href.startsWith("/")) links.push(inline.href);
      if (inline.t === "link" || inline.t === "strong" || inline.t === "em") inline.c.forEach(collect);
    };
    for (const meta of importedPosts) {
      const post = await importedPostLoaders[meta.slug]();
      for (const block of post.blocks) {
        if ("content" in block) block.content.forEach(collect);
        if (block.type === "list") block.items.flat().forEach(collect);
      }
    }
    for (const href of links) expect(known.has(href.replace("/notes/", "").split("#")[0]), href).toBe(true);
  });
});
