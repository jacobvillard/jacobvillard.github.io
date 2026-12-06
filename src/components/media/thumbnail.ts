import type { Media } from "@/content/types";

/**
 * A static preview image for media: the image itself, a YouTube poster, or
 * null for diagrams. Used where a playable embed would be wrong (inside links).
 */
export function mediaThumbnail(media: Media | undefined): string | null {
  if (!media) return null;
  if (media.type === "image") return media.src;
  if (media.type === "youtube") return media.poster ?? `https://i.ytimg.com/vi/${media.src}/hqdefault.jpg`;
  return null;
}
