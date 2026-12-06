import { articles } from "./articles";
import { importedPosts } from "./blog";

export type WritingKind = "devlog" | "technical" | "design";

export interface WritingEntry {
  href: string;
  title: string;
  date: string;
  summary: string;
  kind: WritingKind;
  meta?: string;
}

/** Notes written for this site (articles.ts) that aren't case studies, plus every post imported from WordPress. */
export function allWriting(): WritingEntry[] {
  const designSlugs = new Set(["accessibility-dissertation"]);
  const own: WritingEntry[] = articles
    .filter((a) => a.href.startsWith("/notes/"))
    .map((a) => ({
      href: a.href,
      title: a.title,
      date: a.date,
      summary: a.summary,
      kind: importedPosts.find((post) => `/notes/${post.slug}` === a.href)?.kind ?? (designSlugs.has(a.slug) ? "design" : "technical"),
    }));
  const known = new Set(own.map((e) => e.href));
  const imported: WritingEntry[] = importedPosts
    .filter((p) => !known.has(`/notes/${p.slug}`))
    .map((p) => ({
      href: `/notes/${p.slug}`,
      title: p.title,
      date: p.date,
      summary: p.summary,
      kind: p.kind,
      meta: `${p.minutes} min read${p.images ? ` · ${p.images} images` : ""}`,
    }));
  const extras: WritingEntry[] = [
    // Notes not listed in articles.ts (their titles and summaries match each note's own meta).
    {
      href: "/notes/crazy-chess",
      title: "An idea for a version of crazy chess",
      date: "2024-09-17",
      summary: "A paper prototype of chess played with action cards, built and playtested in PowerPoint.",
      kind: "design",
    },
    {
      href: "/notes/imager",
      title: "Design of a social media app: Human Data Interaction",
      date: "2024-06-18",
      summary: "A university design document for a social media app, written for a Human Data Interaction module.",
      kind: "design",
    },
    {
      href: "/notes/portfolio-v3",
      title: "Rebuilding my portfolio in React (v3)",
      date: "2025-07",
      summary: "How v3 of this site was rebuilt from static HTML into a React, Vite and Tailwind app with an interactive terminal.",
      kind: "technical",
    },
  ].filter((e): e is WritingEntry => !known.has(e.href));
  return [...own, ...imported, ...extras].sort((a, b) => b.date.localeCompare(a.date));
}
