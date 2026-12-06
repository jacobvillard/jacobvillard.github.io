import type { NoteMeta } from "@/pages/Note";

export const meta: NoteMeta = {
  title: "Design of a social media app: Human Data Interaction",
  date: "2024-06-18",
  summary: "A university design document for a social media app, written for a Human Data Interaction module.",
  tags: ["UX", "Design"],
};

/** Migrated from the v3 post; content unchanged apart from light copy-editing. */
export default function Body() {
  return (
    <>
      <p>
        I designed a social media app as a university project. There isn't much to add here, but the design document took weeks of work and
        you're welcome to read it.
      </p>
      <h2>Further reading</h2>
      <p>
        <a href="/files/imager.pdf" download="imager.pdf">
          Download the design document (PDF)
        </a>
      </p>
      <p className="mt-16 border-t pt-6 font-mono text-[0.78rem] text-faint hairline">
        An earlier version of this post is on{" "}
        <a
          href="https://jacobvillard.wordpress.com/2024/06/18/design-of-a-social-media-app-human-data-interaction/"
          target="_blank"
          rel="noopener noreferrer"
        >
          WordPress
        </a>
        .
      </p>
    </>
  );
}
