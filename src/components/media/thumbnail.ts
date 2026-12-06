import type { Media } from "@/content/types";
import thumbnails from "@/content/generated/thumbnails.json";

const local: Record<string, { src: string } | undefined> = thumbnails;

/**
 * The best poster for a YouTube video: the HD copy saved by scripts/fetch-thumbnails.mjs
 * (1280px where YouTube has one), else YouTube's own 480px hqdefault.
 */
export function youtubePoster(id: string): string {
  return local[id]?.src ?? `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

/**
 * A static preview image for media: the image itself, a YouTube poster, or
 * null for diagrams. Used where a playable embed would be wrong (inside links).
 */
export function mediaThumbnail(media: Media | undefined): string | null {
  if (!media) return null;
  if (media.type === "image") return media.src;
  if (media.type === "youtube") return media.poster ?? youtubePoster(media.src);
  return null;
}
