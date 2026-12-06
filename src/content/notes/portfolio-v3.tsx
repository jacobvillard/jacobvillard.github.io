import { Link } from "react-router-dom";
import type { NoteMeta } from "@/pages/Note";

export const meta: NoteMeta = {
  title: "Rebuilding my portfolio in React (v3)",
  date: "2025-07",
  summary: "How v3 of this site was rebuilt from static HTML into a React, Vite and Tailwind app with an interactive terminal.",
  tags: [
    "React",
    "Tailwind",
    "Vite"
  ]
};

/** Migrated from the v3 post (src/pages in v3.0.1); content unchanged apart from light copy-editing. */
export default function Body() {
  return (
    <>
      <p>
        This post describes v3 of this site, which is archived and still running at <a href="/siteHist/v3/">/siteHist/v3/</a>. The current
        version is described in <Link to="/notes/portfolio-v4">How v4 was built</Link>.
      </p>
      <p>
          My original portfolio was a simple static site made with plain HTML and CSS. While functional,
          it lacked the flexibility and interactivity I wanted. This version
          is a complete rebuild using <strong>React</strong>,{" "}
          <strong>Vite</strong>, and <strong>TailwindCSS</strong>, technologies I
          learned specifically for this project.
      </p>

      <h2>From Static to Dynamic</h2>
      <p>
          I componentised the entire site—every section, card, and button is now a
          reusable React component. This made it easy to update and scale while
          maintaining consistency across the interface.
      </p>

      <h2>Custom Design System with Tailwind</h2>
      <p>
          The site uses a customised Tailwind theme built with HSL colour tokens
          for full terminal aesthetics—glow animations, neon colours, and smooth
          transitions. I also created a utility-based spacing and typography system
          for clean layout control.
      </p>

      <h2>Embedded Media Support</h2>
      <p>
          Projects can now display local videos, YouTube embeds, or screenshots,
          rendered conditionally based on type. The layout adapts for different
          aspect ratios while preserving clarity and responsiveness.
      </p>

      <h2>Interactive Terminal Interface</h2>
      <p>
          One standout feature is the interactive terminal—a floating, resizable
          window where visitors can type commands like <code>help</code>,{" "}
          <code>whoami</code>, and <code>siteinfo</code>. It supports fetch-based
          commands (e.g. latest GitHub commits) and mimics CLI behaviour with
          history navigation, cursor blinking, and auto-scroll.
      </p>

      <h2>Client-side Routing with React Router</h2>
      <p>
          Blog posts and pages are rendered dynamically using React Router’s{" "}
          <code>:slug</code> route, allowing for modular navigation without page
          reloads. I also implemented graceful 404 handling for unmatched routes.
      </p>

      <h2>Built with Vite</h2>
      <p>
          Using Vite gave me near-instant hot reloads and a smooth dev experience.
          I also configured alias imports with <code>@</code> to keep paths clean,
          and set up plugin-free static file handling for lightweight deployment.
      </p>

      <h2>In summary</h2>
      <p>
          This portfolio isn’t just a container for my projects—it’s a reflection
          of how I think and build as a developer. From React and Tailwind to
          custom terminal interfaces and embed support, everything here was built
          from the ground up as a learning experience and professional platform.
      </p>

      <h2>Further reading</h2>
      <p>
          You can <a
                     href="https://github.com/jacobvillard/jacobvillard.github.io"
                     target="_blank" rel="noopener noreferrer">view the source code on GitHub</a>.
      </p>
    </>
  );
}
