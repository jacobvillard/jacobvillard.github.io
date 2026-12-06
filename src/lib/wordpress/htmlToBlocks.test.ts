import { describe, expect, it } from "vitest";
import { decodeEntities, htmlToBlocks, safeHref, youtubeId } from "./htmlToBlocks";

describe("htmlToBlocks", () => {
  it("converts paragraphs with inline formatting and links", () => {
    expect(htmlToBlocks('<p class="wp-block-paragraph">Hello <strong>bold</strong> and <a href="https://x.dev">a link</a>.</p>')).toEqual([
      {
        type: "paragraph",
        content: [
          { t: "text", v: "Hello " },
          { t: "strong", c: [{ t: "text", v: "bold" }] },
          { t: "text", v: " and " },
          { t: "link", href: "https://x.dev", c: [{ t: "text", v: "a link" }] },
          { t: "text", v: "." },
        ],
      },
    ]);
  });

  it("drops scripts, styles, event handlers and unsafe links, keeping only text", () => {
    const blocks = htmlToBlocks(
      '<script>alert(1)</script><style>p{}</style><p onclick="x()">Safe <a href="javascript:alert(1)">text</a></p><form><input></form>',
    );
    expect(blocks).toEqual([{ type: "paragraph", content: [{ t: "text", v: "Safe text" }] }]);
    expect(JSON.stringify(blocks)).not.toMatch(/script|onclick|javascript/);
  });

  it("maps headings to levels 2-4 with ids", () => {
    const blocks = htmlToBlocks("<h2>Design &amp; Code</h2><h5>Small</h5>");
    expect(blocks[0]).toMatchObject({ type: "heading", level: 2, id: "design-code" });
    expect(blocks[1]).toMatchObject({ type: "heading", level: 4 });
  });

  it("converts figures with captions, galleries and YouTube embeds", () => {
    const html = `
      <figure class="wp-block-image size-large"><img src="https://site/wp-content/uploads/a.png?w=1024" alt="A" data-orig-size="1920,1080"><figcaption>Cap <em>tion</em></figcaption></figure>
      <figure class="wp-block-gallery"><figure><img src="https://s/b.png"></figure><figure><img src="https://s/c.png"></figure></figure>
      <figure class="wp-block-embed is-provider-youtube"><div class="wp-block-embed__wrapper"><iframe src="https://www.youtube.com/embed/fuYp80CRjw4?version=3" title="Demo"></iframe></div></figure>`;
    const blocks = htmlToBlocks(html, { image: (src) => src.replace(/\?.*$/, "") });
    expect(blocks[0]).toEqual({
      type: "image",
      src: "https://site/wp-content/uploads/a.png",
      alt: "A",
      width: 1920,
      height: 1080,
      caption: [
        { t: "text", v: "Cap " },
        { t: "em", c: [{ t: "text", v: "tion" }] },
      ],
    });
    expect(blocks[1]).toMatchObject({ type: "gallery", images: [{ src: "https://s/b.png" }, { src: "https://s/c.png" }] });
    expect(blocks[2]).toEqual({ type: "youtube", id: "fuYp80CRjw4", title: "Demo" });
  });

  it("skips the generated table of contents but keeps real lists", () => {
    const blocks = htmlToBlocks(
      '<nav class="wp-block-table-of-contents"><ol><li><a href="#a">A</a></li></ol></nav><ul class="wp-block-list"><li>One</li><li>Two <strong>2</strong></li></ul>',
    );
    expect(blocks).toEqual([
      {
        type: "list",
        ordered: false,
        items: [
          [{ t: "text", v: "One" }],
          [
            { t: "text", v: "Two " },
            { t: "strong", c: [{ t: "text", v: "2" }] },
          ],
        ],
      },
    ]);
  });

  it("rewrites links through the link option and tolerates broken markup", () => {
    const blocks = htmlToBlocks('<div><p>See <a href="https://old.blog/post">this</a><p>unclosed</div>', {
      link: (href) => (href === "https://old.blog/post" ? "/notes/post" : href),
    });
    expect(blocks[0]).toMatchObject({
      type: "paragraph",
      content: [
        { t: "text", v: "See " },
        { t: "link", href: "/notes/post" },
      ],
    });
    expect(blocks[1]).toEqual({ type: "paragraph", content: [{ t: "text", v: "unclosed" }] });
  });
});

describe("helpers", () => {
  it("decodes named and numeric entities", () => {
    expect(decodeEntities("A&amp;B &#8217;&#x2019; &nbsp;&hellip;")).toBe("A&B ’’  …");
  });
  it("accepts only http(s) and mailto links", () => {
    expect(safeHref("https://a.b")).toBe("https://a.b");
    expect(safeHref("mailto:a@b.c")).toBe("mailto:a@b.c");
    expect(safeHref("javascript:alert(1)")).toBeNull();
    expect(safeHref("data:text/html,x")).toBeNull();
  });
  it("finds YouTube ids", () => {
    expect(youtubeId("https://youtu.be/7PDsUQXIJmA")).toBe("7PDsUQXIJmA");
    expect(youtubeId("https://www.youtube.com/watch?v=7PDsUQXIJmA&t=1")).toBe("7PDsUQXIJmA");
  });
});
