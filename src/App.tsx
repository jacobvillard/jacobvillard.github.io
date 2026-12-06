import { lazy, Suspense, useEffect, type ReactNode } from "react";
import { ErrorBoundary } from "@/components/layout/ErrorBoundary";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { AStarLoader } from "@/components/loader/AStarLoader";
import { Terminal } from "@/features/terminal";
import { own } from "@/lib/own";
import Home from "@/pages/Home";

// Route-level code splitting: only the homepage ships in the entry chunk.
const CaseStudy = lazy(() => import("@/pages/CaseStudy"));
const Archive = lazy(() => import("@/pages/Archive"));
const Note = lazy(() => import("@/pages/Note"));
const Notes = lazy(() => import("@/pages/Notes"));
const Cv = lazy(() => import("@/pages/Cv"));
const PathfindingLab = lazy(() => import("@/pages/PathfindingLab"));
const NotFound = lazy(() => import("@/pages/NotFound"));

/** Old v3 blog URLs → their v4 homes, so existing links keep working. */
const legacyRedirects: Record<string, string> = {
  TetrisInventory: "/work/tetris-inventory",
  AStar: "/work/hierarchical-astar",
  FallenVestige: "/work/fallen-vestige",
  FpsDemo: "/notes/fps-demo",
  Portfolio: "/notes/portfolio-v3",
  AccessibilityDissertation: "/notes/accessibility-dissertation",
  ChessGame: "/notes/crazy-chess",
  Imager: "/notes/imager",
  EmuWar: "/work/archive",
};

/** Error boundary that resets on navigation, so one broken page doesn't break the next. */
function PageBoundary({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return <ErrorBoundary key={pathname}>{children}</ErrorBoundary>;
}

function LegacyBlogRedirect() {
  const slug = useLocation().pathname.split("/")[2] ?? "";
  return <Navigate to={own(legacyRedirects, slug) ?? "/#writing"} replace />;
}

/** Scroll to top on route change, or to the #hash target if present. */
function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0 });
      return;
    }
    // The target may be on a lazily-loaded page: retry for up to ~2 s while its chunk arrives.
    // A malformed fragment such as #% makes decodeURIComponent throw; there is nothing to scroll to then.
    let id: string;
    try {
      id = decodeURIComponent(hash.slice(1));
    } catch {
      return;
    }
    let frame = 0;
    let tries = 0;
    const attempt = () => {
      const target = document.getElementById(id);
      if (target) target.scrollIntoView();
      else if (tries++ < 120) frame = requestAnimationFrame(attempt);
    };
    frame = requestAnimationFrame(attempt);
    return () => cancelAnimationFrame(frame);
  }, [pathname, hash]);
  return null;
}

function RouteFallback() {
  return (
    <div className="grid min-h-[70vh] place-items-center pt-[var(--header-h)]">
      <AStarLoader size="md" label="Loading page" />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <a
        href="#main"
        className="sr-only z-[60] bg-fg px-4 py-2 font-mono text-sm text-ink focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <ScrollManager />
      <SiteHeader />
      <main id="main">
        <PageBoundary>
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/work/archive" element={<Archive />} />
              <Route path="/work/:slug" element={<CaseStudy />} />
              <Route path="/cv" element={<Cv />} />
              <Route path="/notes" element={<Notes />} />
              <Route path="/notes/:slug" element={<Note />} />
              <Route path="/lab/pathfinding" element={<PathfindingLab />} />
              <Route path="/blog/*" element={<LegacyBlogRedirect />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </PageBoundary>
      </main>
      <SiteFooter />
      <Terminal />
    </BrowserRouter>
  );
}
