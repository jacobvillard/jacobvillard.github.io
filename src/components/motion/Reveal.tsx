import { createElement, useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from "react";

export type RevealVariant = "up" | "fade" | "left" | "mask" | "scale" | "draw-y" | "draw-x";

interface RevealProps {
  as?: ElementType;
  variant?: RevealVariant;
  /** Stagger index: each step adds 70ms of delay (see index.css). */
  index?: number;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  id?: string;
}

/**
 * Shared observer for every reveal on the page: one IntersectionObserver
 * instead of one per element. Elements get `.is-in` once and are unobserved.
 */
let sharedObserver: IntersectionObserver | null = null;
function observe(el: Element) {
  if (typeof IntersectionObserver === "undefined") {
    el.classList.add("is-in");
    return () => undefined;
  }
  sharedObserver ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          sharedObserver?.unobserve(entry.target);
        }
      }
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.01 },
  );
  sharedObserver.observe(el);
  return () => sharedObserver?.unobserve(el);
}

/**
 * Scroll-triggered entrance. Pure CSS transitions on transform/opacity/clip-path,
 * driven by a class toggle — React never re-renders on scroll. Content is fully
 * visible unless `html.motion-ok` is set (see main.tsx), so it degrades safely.
 */
export function Reveal({ as = "div", variant = "up", index = 0, className, style, children, id }: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);
  useEffect(() => (ref.current ? observe(ref.current) : undefined), []);
  return createElement(
    as,
    { ref, id, className, "data-reveal": variant, style: { ...style, "--i": index } as CSSProperties },
    // The mask variant clips an inner span, never the observed element itself: a fully
    // clipped target has zero visible area, so IntersectionObserver would never fire.
    variant === "mask" ? createElement("span", { className: "reveal-mask" }, children) : children,
  );
}
