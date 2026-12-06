/**
 * Structured content for posts imported from WordPress. Posts are stored as
 * these blocks (JSON), never as HTML, and rendered as React elements, so no
 * imported markup ever reaches the DOM.
 */
export type Inline =
  | { t: "text"; v: string }
  | { t: "strong"; c: Inline[] }
  | { t: "em"; c: Inline[] }
  | { t: "code"; v: string }
  | { t: "link"; href: string; c: Inline[] }
  | { t: "br" };

export interface ImageRef {
  src: string;
  alt: string;
  width?: number;
  height?: number;
}

/** A gallery image, with an optional plain-text caption. */
export interface GalleryImage extends ImageRef {
  caption?: string;
}

export type Block =
  | { type: "heading"; level: 2 | 3 | 4; id: string; content: Inline[] }
  | { type: "paragraph"; content: Inline[] }
  | { type: "list"; ordered: boolean; items: Inline[][] }
  | { type: "quote"; content: Inline[] }
  | ({ type: "image"; caption?: Inline[] } & ImageRef)
  | { type: "gallery"; images: GalleryImage[] }
  | { type: "youtube"; id: string; title: string; caption?: Inline[] }
  | { type: "file"; href: string; label: string };

export interface ImportedPost {
  slug: string;
  title: string;
  date: string;
  /** The original post on WordPress. */
  source: string;
  blocks: Block[];
}
