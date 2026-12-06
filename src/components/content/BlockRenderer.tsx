import { Link } from "react-router-dom";
import { Media } from "@/components/media/Media";
import type { Block, Inline } from "@/lib/wordpress/blocks";

/** Renders imported inline content as React elements. Links were sanitised at import time. */
function Inlines({ content }: { content: Inline[] }) {
  return (
    <>
      {content.map((inline, i) => {
        switch (inline.t) {
          case "text":
            return inline.v;
          case "br":
            return <br key={i} />;
          case "code":
            return <code key={i}>{inline.v}</code>;
          case "strong":
            return (
              <strong key={i}>
                <Inlines content={inline.c} />
              </strong>
            );
          case "em":
            return (
              <em key={i}>
                <Inlines content={inline.c} />
              </em>
            );
          case "link":
            return inline.href.startsWith("/") ? (
              <Link key={i} to={inline.href}>
                <Inlines content={inline.c} />
              </Link>
            ) : (
              <a key={i} href={inline.href} target="_blank" rel="noopener noreferrer">
                <Inlines content={inline.c} />
              </a>
            );
        }
      })}
    </>
  );
}

/** Renders a post imported from WordPress. No HTML is involved: every block maps to a fixed element. */
export function BlockRenderer({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((block, i) => {
        switch (block.type) {
          case "heading": {
            const Tag = `h${block.level}` as "h2" | "h3" | "h4";
            return (
              <Tag key={i} id={block.id}>
                <Inlines content={block.content} />
              </Tag>
            );
          }
          case "paragraph":
            return (
              <p key={i}>
                <Inlines content={block.content} />
              </p>
            );
          case "list": {
            const List = block.ordered ? "ol" : "ul";
            return (
              <List key={i}>
                {block.items.map((item, j) => (
                  <li key={j}>
                    <Inlines content={item} />
                  </li>
                ))}
              </List>
            );
          }
          case "quote":
            return (
              <blockquote key={i}>
                <Inlines content={block.content} />
              </blockquote>
            );
          case "image":
            return (
              <figure key={i} className="not-prose my-10">
                <img
                  src={block.src}
                  alt={block.alt}
                  width={block.width}
                  height={block.height}
                  loading="lazy"
                  decoding="async"
                  className="h-auto w-full border hairline"
                />
                {block.caption && (
                  <figcaption className="mt-3 text-sm text-muted">
                    <Inlines content={block.caption} />
                  </figcaption>
                )}
              </figure>
            );
          case "gallery":
            return (
              <div key={i} className="not-prose my-10 grid grid-cols-2 gap-3 md:grid-cols-3">
                {block.images.map((image) => (
                  <figure key={image.src}>
                    <img
                      src={image.src}
                      alt={image.alt}
                      width={image.width}
                      height={image.height}
                      loading="lazy"
                      decoding="async"
                      className="h-auto w-full border hairline"
                    />
                    {image.caption && <figcaption className="mt-2 text-xs text-muted">{image.caption}</figcaption>}
                  </figure>
                ))}
              </div>
            );
          case "youtube":
            return (
              <figure key={i} className="not-prose my-10">
                <Media media={{ type: "youtube", src: block.id, alt: block.title }} className="border hairline" />
                {block.caption && (
                  <figcaption className="mt-3 text-sm text-muted">
                    <Inlines content={block.caption} />
                  </figcaption>
                )}
              </figure>
            );
          case "file":
            return (
              <p key={i}>
                <a href={block.href} target="_blank" rel="noopener noreferrer">
                  {block.label} ↗
                </a>
              </p>
            );
        }
      })}
    </>
  );
}
