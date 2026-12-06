import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { profile } from "@/content/profile";
import { terminalController } from "@/features/terminal/controller";

const NAV = [
  { id: "work", label: "Work" },
  { id: "experience", label: "Experience" },
  { id: "skills", label: "Skills" },
  { id: "writing", label: "Writing" },
  { id: "versions", label: "Versions" },
  { id: "contact", label: "Contact" },
] as const;

/** Tracks which homepage section is under the reading line (40% down the viewport). */
function useActiveSection(enabled: boolean) {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    if (!enabled) {
      setActive(null);
      return;
    }
    const sections = NAV.map((n) => document.getElementById(n.id)).filter((el): el is HTMLElement => !!el);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setActive(entry.target.id);
      },
      { rootMargin: "-40% 0px -59% 0px" },
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [enabled]);
  return active;
}

export function SiteHeader() {
  const { pathname } = useLocation();
  const onHome = pathname === "/";
  const active = useActiveSection(onHome);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Slide the active-section indicator under the matching nav link.
  useEffect(() => {
    const link = active ? navRef.current?.querySelector<HTMLElement>(`[data-nav="${active}"]`) : null;
    setIndicator(link ? { left: link.offsetLeft, width: link.offsetWidth } : null);
  }, [active]);

  useEffect(() => setMenuOpen(false), [pathname]);
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const href = (id: string) => (onHome ? `#${id}` : `/#${id}`);

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 h-[var(--header-h)] transition-[background-color,border-color] duration-base ${
          scrolled || menuOpen ? "bg-ink/90 backdrop-blur-sm border-b hairline" : "border-b border-transparent"
        }`}
      >
        <div className="container flex h-full items-center justify-between gap-6">
          <Link to="/" className="group flex items-center gap-3" aria-label={`${profile.name} — home`}>
            <Mark />
            <span className="font-mono text-[0.8rem] tracking-wide text-fg">
              jacob<span className="text-faint">.</span>villard
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden lg:block">
            <div ref={navRef} className="relative flex items-center gap-7">
              {NAV.map((item) => (
                <a
                  key={item.id}
                  data-nav={item.id}
                  href={href(item.id)}
                  aria-current={active === item.id ? "true" : undefined}
                  className={`py-2 font-mono text-[0.75rem] tracking-wide transition-colors duration-fast ${
                    active === item.id ? "text-fg" : "text-muted hover:text-fg"
                  }`}
                >
                  {item.label}
                </a>
              ))}
              <span
                aria-hidden
                className="pointer-events-none absolute -bottom-px h-px bg-signal transition-all duration-slow ease-out"
                style={{
                  left: indicator?.left ?? 0,
                  width: indicator?.width ?? 0,
                  opacity: indicator ? 1 : 0,
                }}
              />
            </div>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => terminalController.toggle()}
              className="btn hidden h-8 px-3 text-[0.72rem] sm:inline-flex"
              aria-label="Open the interactive terminal"
            >
              <span className="text-signal">$</span> terminal
              <kbd className="ml-1 hidden border hairline px-1 text-[0.65rem] text-faint md:inline">`</kbd>
            </button>
            <Link to="/cv" className="btn btn-primary hidden h-8 px-3 text-[0.72rem] sm:inline-flex">
              CV
            </Link>
            <button
              type="button"
              className="btn h-8 w-8 justify-center px-0 lg:hidden"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              onClick={() => setMenuOpen((o) => !o)}
            >
              <span className="relative block h-2.5 w-3.5">
                <span
                  className={`absolute left-0 h-px w-full bg-fg transition-transform duration-base ${menuOpen ? "top-1 rotate-45" : "top-0"}`}
                />
                <span
                  className={`absolute left-0 h-px w-full bg-fg transition-transform duration-base ${menuOpen ? "top-1 -rotate-45" : "top-2"}`}
                />
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Outside <header>: its backdrop blur would otherwise become this fixed panel's containing block.
          The page behind is scroll-locked, so the panel scrolls itself on short (landscape) screens. */}
      {menuOpen && (
        <div
          id="mobile-menu"
          className="fixed inset-x-0 bottom-0 top-[var(--header-h)] z-40 overflow-y-auto overscroll-contain bg-ink lg:hidden"
        >
          <nav aria-label="Mobile" className="container flex flex-col pb-10 pt-6">
            {NAV.map((item, i) => (
              <a
                key={item.id}
                href={href(item.id)}
                onClick={() => setMenuOpen(false)}
                className="flex items-baseline justify-between border-b hairline py-4 text-2xl font-semibold animate-in fade-in slide-in-from-bottom-2 fill-mode-both"
                style={{ animationDelay: `${i * 40}ms` }}
              >
                {item.label}
                <span className="label">0{i + 1}</span>
              </a>
            ))}
            <div className="mt-8 flex gap-3">
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setMenuOpen(false);
                  terminalController.open();
                }}
              >
                <span className="text-signal">$</span> terminal
              </button>
              <Link to="/cv" className="btn btn-primary" onClick={() => setMenuOpen(false)}>
                CV
              </Link>
            </div>
          </nav>
        </div>
      )}
    </>
  );
}

/** Logo mark: a 3×3 node grid with a two-segment amber route — A* in nine pixels. */
function Mark() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden className="shrink-0">
      {[3, 11, 19].flatMap((y) =>
        [3, 11, 19].map((x) => <rect key={`${x}-${y}`} x={x - 1.5} y={y - 1.5} width="3" height="3" fill="rgb(var(--line) / 0.35)" />),
      )}
      <path
        d="M3 19 L3 11 L19 11 L19 3"
        fill="none"
        stroke="rgb(var(--path))"
        strokeWidth="1.5"
        className="transition-[stroke-dashoffset] duration-slow ease-out [stroke-dasharray:40] group-hover:[stroke-dashoffset:40]"
      />
      <rect x="1.5" y="17.5" width="3" height="3" fill="rgb(var(--fg))" />
      <rect x="17.5" y="1.5" width="3" height="3" fill="rgb(var(--path))" />
    </svg>
  );
}
