import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

/**
 * Design tokens live as CSS variables in src/index.css (single source of truth).
 * Tailwind maps them to utility names so components never hard-code colours.
 */
const token = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    container: {
      center: true,
      padding: { DEFAULT: "1.25rem", md: "2rem", lg: "3rem" },
      screens: { "2xl": "1320px" },
    },
    extend: {
      fontFamily: {
        sans: ['"Instrument Sans"', "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        ink: token("ink"),
        surface: token("surface"),
        raised: token("raised"),
        line: token("line"),
        fg: token("fg"),
        muted: token("muted"),
        faint: token("faint"),
        signal: token("signal"),
        path: token("path"),
        danger: token("danger"),
      },
      fontSize: {
        // Fluid display sizes (clamp) for the editorial headings.
        "display-xl": ["clamp(2.75rem, 7.2vw, 6.25rem)", { lineHeight: "0.95", letterSpacing: "-0.035em" }],
        "display-lg": ["clamp(2.1rem, 4.6vw, 3.75rem)", { lineHeight: "1.02", letterSpacing: "-0.03em" }],
        "display-md": ["clamp(1.6rem, 2.6vw, 2.25rem)", { lineHeight: "1.1", letterSpacing: "-0.02em" }],
      },
      transitionTimingFunction: {
        out: "cubic-bezier(0.16, 1, 0.3, 1)",
        "in-out": "cubic-bezier(0.65, 0, 0.35, 1)",
      },
      transitionDuration: {
        fast: "180ms",
        base: "320ms",
        slow: "640ms",
      },
      maxWidth: {
        prose: "68ch",
      },
    },
  },
  plugins: [animate],
} satisfies Config;
