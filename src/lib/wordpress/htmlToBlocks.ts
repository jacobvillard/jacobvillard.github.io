import type { Block, GalleryImage, ImageRef, Inline } from "./blocks.ts";

/*
 * Converts WordPress post HTML into safe structured blocks.
 *
 * WordPress (Gutenberg) output is regular, so a small lenient tokenizer and tree
 * walk is enough; nothing here touches the DOM and no HTML is ever kept. Only
 * known block shapes are converted (paragraphs, headings, lists, quotes, images,
 * galleries, YouTube embeds and file downloads); scripts, styles, forms and
 * unknown embeds are dropped. Links are kept only for http(s) and mailto URLs.
 *
 * This file runs both in Vitest and directly under `node --experimental-strip-types`
 * (scripts/import-wordpress.mjs), so it uses only erasable TypeScript syntax.
 */

interface Element {
  tag: string;
  attrs: Record<string, string>;
  children: Node[];
}
type Node = Element | string;

export interface ConvertOptions {
  /** Rewrites an image URL (e.g. to a downloaded local copy). Return null to drop the image. */
  image?: (src: string) => string | null;
  /** Rewrites a link URL (e.g. other imported posts to their new routes). */
  link?: (href: string) => string;
}

const VOID = new Set(["img", "br", "hr", "source", "input", "meta", "link", "wbr", "col", "area", "embed", "param", "track"]);
const DROP = new Set(["script", "style", "noscript", "template", "form", "button", "svg", "object", "select", "textarea", "nav"]);

/** Opening one of these implicitly closes an open <p> (as browsers do). */
const CLOSES_P = new Set([
  "p",
  "div",
  "ul",
  "ol",
  "figure",
  "blockquote",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "table",
  "section",
  "pre",
  "hr",
]);

const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", ndash: "–", mdash: "—" };

/** Decodes HTML character references. */
export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === "#") {
      const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : match;
    }
    return NAMED[code.toLowerCase()] ?? match;
  });
}

function parseAttrs(source: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  for (const m of source.matchAll(/([a-zA-Z_:][\w:.-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) {
    attrs[m[1].toLowerCase()] = decodeEntities(m[2] ?? m[3] ?? m[4] ?? "");
  }
  return attrs;
}

/** Builds a lenient element tree: unknown closing tags are ignored, unclosed tags close with their parent. */
export function parseHtml(html: string): Element {
  const root: Element = { tag: "#root", attrs: {}, children: [] };
  const stack: Element[] = [root];
  const tokens = /<!--[\s\S]*?-->|<\/([a-zA-Z][\w-]*)\s*>|<([a-zA-Z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>|([^<]+|<)/g;
  let dropDepth = 0;

  for (const m of html.matchAll(tokens)) {
    const [, closeTag, openTag, attrSource, selfClose, text] = m;
    const top = stack[stack.length - 1];
    if (text !== undefined) {
      if (dropDepth === 0) top.children.push(decodeEntities(text));
    } else if (openTag) {
      const tag = openTag.toLowerCase();
      if (DROP.has(tag)) {
        if (!VOID.has(tag) && !selfClose) dropDepth += 1;
        if (dropDepth > 0 && !VOID.has(tag) && !selfClose) stack.push({ tag, attrs: {}, children: [] });
        continue;
      }
      if (dropDepth > 0) {
        if (!VOID.has(tag) && !selfClose) stack.push({ tag, attrs: {}, children: [] });
        continue;
      }
      // Implicit end tags: a block start closes an open <p>, and <li> closes a previous <li>.
      const pIndex = stack.map((e) => e.tag).lastIndexOf("p");
      if (CLOSES_P.has(tag) && pIndex > 0) stack.length = pIndex;
      if (tag === "li") {
        const liIndex = stack.map((e) => e.tag).lastIndexOf("li");
        const listIndex = Math.max(stack.map((e) => e.tag).lastIndexOf("ul"), stack.map((e) => e.tag).lastIndexOf("ol"));
        if (liIndex > 0 && liIndex > listIndex) stack.length = liIndex;
      }
      const parent = stack[stack.length - 1];
      const element: Element = { tag, attrs: parseAttrs(attrSource ?? ""), children: [] };
      parent.children.push(element);
      if (!VOID.has(tag) && !selfClose) stack.push(element);
    } else if (closeTag) {
      const tag = closeTag.toLowerCase();
      const index = stack.map((e) => e.tag).lastIndexOf(tag);
      if (index > 0) {
        for (let i = stack.length - 1; i >= index; i -= 1) {
          if (DROP.has(stack[i].tag)) dropDepth = Math.max(0, dropDepth - 1);
        }
        stack.length = index;
      }
    }
  }
  return root;
}

const isElement = (node: Node): node is Element => typeof node !== "string";
const classes = (e: Element) => (e.attrs.class ?? "").split(/\s+/);
const hasClass = (e: Element, prefix: string) => classes(e).some((c) => c.startsWith(prefix));

function textOf(node: Node): string {
  return isElement(node) ? node.children.map(textOf).join("") : node;
}

function findAll(node: Element, tag: string): Element[] {
  const found: Element[] = [];
  for (const child of node.children) {
    if (!isElement(child)) continue;
    if (child.tag === tag) found.push(child);
    found.push(...findAll(child, tag));
  }
  return found;
}

/** Only http(s) and mailto links survive; everything else (javascript:, data:, relative paths) is dropped. */
export function safeHref(href: string | undefined): string | null {
  if (!href) return null;
  const trimmed = href.trim();
  return /^(https?:\/\/|mailto:)/i.test(trimmed) ? trimmed : null;
}

/** Extracts a YouTube video id from any embed or watch URL. */
export function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?(?:.*&)?v=|shorts\/)|youtu\.be\/)([\w-]{11})/);
  return m ? m[1] : null;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

/** Merges adjacent text runs and collapses whitespace; trims the ends of a run of inlines. */
function tidy(inlines: Inline[]): Inline[] {
  const merged: Inline[] = [];
  for (const inline of inlines) {
    const last = merged[merged.length - 1];
    if (inline.t === "text" && last?.t === "text") last.v += inline.v;
    else merged.push(inline.t === "text" ? { t: "text", v: inline.v } : inline);
  }
  for (const inline of merged) if (inline.t === "text") inline.v = inline.v.replace(/\s+/g, " ");
  const first = merged[0];
  if (first?.t === "text") first.v = first.v.trimStart();
  const end = merged[merged.length - 1];
  if (end?.t === "text") end.v = end.v.trimEnd();
  return merged.filter((inline) => !(inline.t === "text" && inline.v === "") && !(inline.t === "link" && inline.c.length === 0));
}

const isBlank = (inlines: Inline[]) => inlines.every((i) => i.t === "br" || (i.t === "text" && i.v.trim() === ""));

export function htmlToBlocks(html: string, options: ConvertOptions = {}): Block[] {
  const blocks: Block[] = [];
  const mapImage = options.image ?? ((src: string) => src);
  const mapLink = options.link ?? ((href: string) => href);

  const inlineOf = (nodes: Node[]): Inline[] => {
    const out: Inline[] = [];
    for (const node of nodes) {
      if (!isElement(node)) {
        out.push({ t: "text", v: node });
        continue;
      }
      switch (node.tag) {
        case "strong":
        case "b": {
          const c = tidy(inlineOf(node.children));
          if (c.length) out.push({ t: "strong", c });
          break;
        }
        case "em":
        case "i": {
          const c = tidy(inlineOf(node.children));
          if (c.length) out.push({ t: "em", c });
          break;
        }
        case "code":
          out.push({ t: "code", v: textOf(node) });
          break;
        case "br":
          out.push({ t: "br" });
          break;
        case "a": {
          const href = safeHref(node.attrs.href);
          const c = inlineOf(node.children);
          if (href) out.push({ t: "link", href: mapLink(href), c });
          else out.push(...c);
          break;
        }
        case "img":
        case "iframe":
        case "figure":
          break; // media inside text is lifted out as its own block
        default:
          out.push(...inlineOf(node.children));
      }
    }
    return out;
  };

  const imageRef = (img: Element): ImageRef | null => {
    const raw = img.attrs["data-orig-file"] || img.attrs.src;
    const src = raw ? mapImage(raw) : null;
    if (!src) return null;
    const ref: ImageRef = { src, alt: (img.attrs.alt ?? "").trim() };
    const width = Number(img.attrs["data-orig-size"]?.split(",")[0] ?? img.attrs.width);
    const height = Number(img.attrs["data-orig-size"]?.split(",")[1] ?? img.attrs.height);
    if (width > 0 && height > 0) {
      ref.width = width;
      ref.height = height;
    }
    return ref;
  };

  const pushText = (inlines: Inline[]) => {
    const content = tidy(inlines);
    if (!isBlank(content)) blocks.push({ type: "paragraph", content });
  };

  const liftMedia = (node: Element) => {
    for (const img of findAll(node, "img")) {
      const ref = imageRef(img);
      if (ref) blocks.push({ type: "image", ...ref });
    }
    for (const frame of findAll(node, "iframe")) {
      const id = youtubeId(frame.attrs.src ?? "");
      if (id) blocks.push({ type: "youtube", id, title: frame.attrs.title ?? "Video" });
    }
  };

  const walk = (nodes: Node[]) => {
    let pending: Node[] = []; // loose inline content between blocks
    const flush = () => {
      if (pending.length) pushText(inlineOf(pending));
      pending = [];
    };

    for (const node of nodes) {
      if (!isElement(node)) {
        pending.push(node);
        continue;
      }
      const { tag } = node;

      if (["strong", "b", "em", "i", "a", "span", "code", "br"].includes(tag)) {
        pending.push(node);
        continue;
      }
      flush();

      if (/^h[1-6]$/.test(tag)) {
        const content = tidy(inlineOf(node.children));
        const level = Math.min(4, Math.max(2, Number(tag[1]))) as 2 | 3 | 4;
        if (!isBlank(content)) blocks.push({ type: "heading", level, id: slugify(node.attrs.id || textOf(node)), content });
      } else if (tag === "p") {
        pushText(inlineOf(node.children));
        liftMedia(node);
      } else if (tag === "ul" || tag === "ol") {
        if (hasClass(node, "wp-block-table-of-contents")) continue;
        const items = node.children
          .filter(isElement)
          .filter((li) => li.tag === "li")
          .map((li) => tidy(inlineOf(li.children.filter((c) => !isElement(c) || (c.tag !== "ul" && c.tag !== "ol")))))
          .filter((item) => !isBlank(item));
        if (items.length) blocks.push({ type: "list", ordered: tag === "ol", items });
        for (const li of node.children.filter(isElement)) {
          for (const nested of li.children.filter(isElement).filter((c) => c.tag === "ul" || c.tag === "ol")) walk([nested]);
        }
      } else if (tag === "blockquote") {
        const content = tidy(inlineOf(node.children));
        if (!isBlank(content)) blocks.push({ type: "quote", content });
      } else if (hasClass(node, "wp-block-table-of-contents")) {
        continue;
      } else if (hasClass(node, "wp-block-gallery") || hasClass(node, "wp-block-jetpack-slideshow")) {
        // Each gallery image sits in its own <figure>, optionally with a <figcaption>.
        const figures = findAll(node, "figure");
        const sources = figures.length > 0 ? figures : [node];
        const images = sources
          .flatMap((figure): GalleryImage[] => {
            const img = findAll(figure, "img")[0];
            const ref = img ? imageRef(img) : null;
            const caption = findAll(figure, "figcaption")[0];
            const text = caption ? textOf(caption).replace(/s+/g, " ").trim() : "";
            return ref ? [text ? { ...ref, caption: text } : ref] : [];
          })
          .concat(
            figures.length > 0
              ? []
              : findAll(node, "img")
                  .slice(1)
                  .map(imageRef)
                  .filter((ref): ref is ImageRef => ref !== null),
          );
        const unique = images.filter((img, i) => images.findIndex((other) => other.src === img.src) === i);
        if (unique.length) blocks.push({ type: "gallery", images: unique });
      } else if (tag === "figure" && hasClass(node, "wp-block-embed")) {
        const url = findAll(node, "iframe")[0]?.attrs.src ?? textOf(node);
        const id = youtubeId(url);
        const caption = findAll(node, "figcaption")[0];
        const captionInline = caption ? tidy(inlineOf(caption.children)) : [];
        if (id) {
          blocks.push({
            type: "youtube",
            id,
            title: findAll(node, "iframe")[0]?.attrs.title ?? "Video",
            ...(isBlank(captionInline) ? {} : { caption: captionInline }),
          });
        }
      } else if (tag === "figure" && findAll(node, "img").length > 0) {
        const ref = imageRef(findAll(node, "img")[0]);
        const caption = findAll(node, "figcaption")[0];
        const captionInline = caption ? tidy(inlineOf(caption.children)) : [];
        if (ref) blocks.push({ type: "image", ...ref, ...(isBlank(captionInline) ? {} : { caption: captionInline }) });
      } else if (hasClass(node, "wp-block-file")) {
        const anchor = findAll(node, "a").find((a) => !hasClass(a, "wp-block-file__button"));
        const href = safeHref(anchor?.attrs.href);
        if (anchor && href) blocks.push({ type: "file", href: mapLink(href), label: textOf(anchor).trim() || "Download" });
      } else if (tag === "iframe") {
        const id = youtubeId(node.attrs.src ?? "");
        if (id) blocks.push({ type: "youtube", id, title: node.attrs.title ?? "Video" });
      } else if (tag === "img") {
        const ref = imageRef(node);
        if (ref) blocks.push({ type: "image", ...ref });
      } else {
        walk(node.children); // div, section, figure wrappers, etc.
      }
    }
    flush();
  };

  walk(parseHtml(html).children);
  return blocks;
}
