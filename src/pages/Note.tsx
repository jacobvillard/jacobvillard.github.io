import { useEffect, useState, type ComponentType } from "react";
import { Link, useParams } from "react-router-dom";
import { AStarLoader } from "@/components/loader/AStarLoader";
import { Reveal } from "@/components/motion/Reveal";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { own } from "@/lib/own";
import { BlockRenderer } from "@/components/content/BlockRenderer";
import { importedPostLoaders, importedPosts } from "@/content/blog";
import NotFound from "./NotFound";

/**
 * A note module default-exports its body component and a `meta` object.
 * Notes are code-split: each one is fetched only when visited, behind the A*
 * loader, with a timeout/retry path for slow or failed connections.
 */
export interface NoteMeta {
  title: string;
  date: string; // ISO date (yyyy-mm-dd), or yyyy-mm when the day is unknown
  summary: string;
  tags: string[];
}
interface NoteModule {
  default: ComponentType;
  meta: NoteMeta;
}

/** Posts imported from WordPress (scripts/import-wordpress.mjs), adapted to the note module shape. */
const imported: Record<string, () => Promise<NoteModule>> = Object.fromEntries(
  importedPosts.map((meta) => [
    meta.slug,
    async (): Promise<NoteModule> => {
      const post = await importedPostLoaders[meta.slug]();
      function Body() {
        return (
          <>
            <BlockRenderer blocks={post.blocks} />
            <p className="mt-16 border-t pt-6 font-mono text-[0.78rem] text-faint hairline">
              Originally published on{" "}
              <a href={post.source} target="_blank" rel="noopener noreferrer">
                WordPress
              </a>
              , {formatNoteDate(post.date)}.
            </p>
          </>
        );
      }
      return {
        default: Body,
        meta: {
          title: meta.title,
          date: meta.date,
          summary: meta.summary,
          tags: [meta.kind === "devlog" ? "Fallen Vestige dev log" : meta.kind === "design" ? "Design" : "Technical"],
        },
      };
    },
  ]),
);

const notes: Record<string, () => Promise<NoteModule>> = {
  ...imported,
  "portfolio-v4": () => import("@/content/notes/portfolio-v4"),
  "portfolio-v3": () => import("@/content/notes/portfolio-v3"),
  "fps-demo": () => import("@/content/notes/fps-demo"),
  "accessibility-dissertation": () => import("@/content/notes/accessibility-dissertation"),
  "crazy-chess": () => import("@/content/notes/crazy-chess"),
  imager: () => import("@/content/notes/imager"),
};

/** Formats an ISO date, omitting the day for month-only dates. */
function formatNoteDate(iso: string): string {
  const monthOnly = iso.length === 7;
  const date = new Date(monthOnly ? `${iso}-01` : iso);
  return date.toLocaleDateString(
    "en-GB",
    monthOnly ? { month: "long", year: "numeric" } : { day: "numeric", month: "long", year: "numeric" },
  );
}

type State = { status: "loading" } | { status: "error" } | { status: "ready"; mod: NoteModule };

/** Route entry, keyed by slug so a new note never briefly shows the previous one. */
export default function NoteRoute() {
  const { slug = "" } = useParams();
  return <Note key={slug} slug={slug} />;
}

function Note({ slug }: { slug: string }) {
  const loader = own(notes, slug);
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  useDocumentTitle(state.status === "ready" ? state.mod.meta.title : "Notes");

  useEffect(() => {
    if (!loader) return;
    let cancelled = false;
    setState({ status: "loading" });
    const timer = window.setTimeout(() => !cancelled && setState({ status: "error" }), 15000);
    loader()
      .then((mod) => !cancelled && setState({ status: "ready", mod }))
      .catch(() => !cancelled && setState({ status: "error" }))
      .finally(() => window.clearTimeout(timer));
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [loader, attempt]);

  if (!loader) return <NotFound />;

  if (state.status !== "ready") {
    return (
      <div className="grid min-h-[70vh] place-items-center pt-[var(--header-h)]">
        <AStarLoader
          size="md"
          label="Loading note"
          state={state.status === "error" ? "error" : "loading"}
          errorMessage="This note didn't load. Check your connection."
          onRetry={() => setAttempt((a) => a + 1)}
        />
      </div>
    );
  }

  const { default: Body, meta } = state.mod;
  return (
    <article className="container pb-24 pt-[calc(var(--header-h)+3rem)] md:pt-[calc(var(--header-h)+5rem)]">
      <Link to="/notes" className="label hover:text-fg">
        ← All writing
      </Link>
      <header className="mt-10 max-w-[52rem]">
        <p className="label">
          <time dateTime={meta.date}>{formatNoteDate(meta.date)}</time>
          <span className="text-faint"> / </span>
          {meta.tags.join(" · ")}
        </p>
        <h1 className="mt-5 text-display-lg">
          <Reveal as="span" variant="mask" className="block">
            {meta.title}
          </Reveal>
        </h1>
        <Reveal as="p" index={1} className="mt-5 text-xl leading-relaxed text-muted">
          {meta.summary}
        </Reveal>
      </header>
      <div className="prose-v4 mt-14">
        <Body />
      </div>
    </article>
  );
}
