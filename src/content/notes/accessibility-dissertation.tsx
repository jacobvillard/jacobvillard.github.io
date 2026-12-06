import type { NoteMeta } from "@/pages/Note";

export const meta: NoteMeta = {
  title: "Designing for Everyone: Exploring Accessibility in Games",
  date: "2025-07-06",
  summary: "My dissertation on accessibility in games: player surveys, expert interviews and a Unity prototype tool for developers.",
  tags: ["Accessibility", "Unity", "Research"]
};

/** Migrated from the v3 post (src/pages in v3.0.1); content unchanged apart from light copy-editing. */
export default function Body() {
  return (
    <>
      <p>
          In this dissertation, I explored how video games can be made more inclusive by focusing on
          accessibility—not just for disabled players, but for all kinds of users with diverse needs and
          preferences. The research focused on understanding how accessibility features impact engagement,
          usability, and player identity, drawing from both player surveys and expert interviews.
      </p>

      <p>
          I found that while many developers are now aware of accessibility, it’s still treated as an optional
          feature rather than a core part of game design. Players with disabilities still face barriers like poor
          UI, lack of remapping, or inaccessible mechanics. But I also found evidence that when accessibility is
          prioritised—through things like customisable controls, colour-blind modes, subtitles, and difficulty
          options—games become more enjoyable for everyone.

      </p>

      <p>
          To support these findings, I created a prototype tool in Unity aimed at helping developers implement accessible design from the start. The project encouraged a shift from thinking of accessibility as a niche concern to seeing it as essential for good design.

      </p>

      <p>
          Ultimately, accessibility isn’t just about compliance—it’s about making games better for all players.
      </p>

      <h2>Further reading</h2>
      <p>
          <a href="/files/Villard_Jacob_Dissertation.pdf" download="Villard_Jacob_Dissertation.pdf">Download the dissertation (PDF)</a>
      </p>
    </>
  );
}
